"use client";

import { useRef, useCallback, useEffect } from "react";
import { useElementSelection } from "@/hooks/timeline/element/use-element-selection";
import { TRACK_COLORS } from "@/constants/timeline-constants";
import { cn } from "@/utils/ui";
import { useEditor } from "@/hooks/use-editor";
import {
	Video01Icon,
	HeadphonesIcon,
	TextIcon,
	ImageIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAssetsPanelStore } from "@/stores/assets-panel-store";
import { useTimelineStore } from "@/stores/timeline-store";
import type {
	TimelineTrack,
	TimelineElement,
	TextElement,
	VideoElement,
	ImageElement,
	AudioElement,
} from "@/types/timeline";

const TRACK_HEIGHT = { video: 48, text: 30, audio: 30, sticker: 30 } as const;
const LONG_PRESS_MS = 300;
const DRAG_MOVE_THRESHOLD = 3;
const EDGE_ZONE_PX = 48;
const EDGE_SCROLL_SPEED = 0.008;

interface DragState {
	elementId: string | null;
	startX: number;
	offsetX: number;
	elementNode: HTMLElement | null;
	originalStartTime: number;
	longPressTimer: ReturnType<typeof setTimeout> | null;
	active: boolean;
	moved: boolean;
	currentTouchX: number;
	autoScrollRaf: number | null;
}

function createInitialDragState(): DragState {
	return {
		elementId: null,
		startX: 0,
		offsetX: 0,
		elementNode: null,
		originalStartTime: 0,
		longPressTimer: null,
		active: false,
		moved: false,
		currentTouchX: 0,
		autoScrollRaf: null,
	};
}

function VideoElementContent({ element }: { element: VideoElement }) {
	return (
		<>
			<HugeiconsIcon
				icon={Video01Icon}
				className="size-4 shrink-0 opacity-80"
			/>
			<span className="truncate">{element.name}</span>
		</>
	);
}

function ImageElementContent({
	element,
	thumbnailUrl,
}: {
	element: ImageElement;
	thumbnailUrl: string | undefined;
}) {
	if (thumbnailUrl) {
		return (
			<>
				<div
					className="size-8 shrink-0 rounded bg-cover bg-center"
					style={{ backgroundImage: `url(${thumbnailUrl})` }}
				/>
				<span className="truncate">{element.name}</span>
			</>
		);
	}

	return (
		<>
			<HugeiconsIcon icon={ImageIcon} className="size-4 shrink-0 opacity-80" />
			<span className="truncate">{element.name}</span>
		</>
	);
}

function AudioElementContent({ element }: { element: AudioElement }) {
	return (
		<>
			<HugeiconsIcon
				icon={HeadphonesIcon}
				className="size-4 shrink-0 opacity-80"
			/>
			<span className="truncate">{element.name}</span>
		</>
	);
}

function TextElementContent({ element }: { element: TextElement }) {
	return (
		<>
			<HugeiconsIcon icon={TextIcon} className="size-4 shrink-0 opacity-80" />
			<span className="truncate">{element.content || element.name}</span>
		</>
	);
}

function ElementContent({
	element,
	thumbnailUrl,
}: {
	element: TimelineElement;
	thumbnailUrl: string | undefined;
}) {
	if (element.type === "video") {
		return <VideoElementContent element={element} />;
	}
	if (element.type === "image") {
		return (
			<ImageElementContent element={element} thumbnailUrl={thumbnailUrl} />
		);
	}
	if (element.type === "audio") {
		return <AudioElementContent element={element} />;
	}
	if (element.type === "text") {
		return <TextElementContent element={element} />;
	}
	return <span className="truncate">{(element as { name: string }).name}</span>;
}

interface MobileTrackProps {
	track: TimelineTrack;
	timeToPixels: (params: { time: number }) => number;
	pixelsToTime: (params: { pixels: number }) => number;
	containerRef: React.RefObject<HTMLElement | null>;
	onDragActiveChange?: ({ active }: { active: boolean }) => void;
}

export function MobileTrack({
	track,
	timeToPixels,
	pixelsToTime,
	containerRef,
	onDragActiveChange,
}: MobileTrackProps) {
	const { isElementSelected, selectElement } = useElementSelection();
	const setSheet = useAssetsPanelStore((s) => s.setSheet);
	const editor = useEditor();
	const trackColor = TRACK_COLORS[track.type].background;
	const mediaAssets = editor.media.getAssets();
	const dragRef = useRef<DragState>(createInitialDragState());
	const elementRefsMap = useRef<Map<string, HTMLButtonElement>>(new Map());

	const clearLongPressTimer = useCallback(() => {
		const drag = dragRef.current;
		if (drag.longPressTimer) {
			clearTimeout(drag.longPressTimer);
			drag.longPressTimer = null;
		}
	}, []);

	const stopAutoScroll = useCallback(() => {
		const drag = dragRef.current;
		if (drag.autoScrollRaf != null) {
			cancelAnimationFrame(drag.autoScrollRaf);
			drag.autoScrollRaf = null;
		}
	}, []);

	const preventPageScroll = useCallback((e: TouchEvent) => {
		if (dragRef.current.active) {
			e.preventDefault();
		}
	}, []);

	const resetDrag = useCallback(() => {
		const drag = dragRef.current;
		clearLongPressTimer();
		stopAutoScroll();
		document.removeEventListener("touchmove", preventPageScroll);
		if (drag.elementNode) {
			drag.elementNode.style.transform = "";
			drag.elementNode.style.zIndex = "";
			drag.elementNode.style.opacity = "";
			drag.elementNode.style.boxShadow = "";
		}
		dragRef.current = createInitialDragState();
	}, [clearLongPressTimer, stopAutoScroll, preventPageScroll]);

	const runAutoScroll = useCallback(() => {
		const drag = dragRef.current;
		if (!drag.active) return;

		const container = containerRef.current;
		if (!container) return;

		const rect = container.getBoundingClientRect();
		const touchX = drag.currentTouchX;
		const distFromLeft = touchX - rect.left;
		const distFromRight = rect.right - touchX;

		let scrollDelta = 0;
		if (distFromLeft < EDGE_ZONE_PX) {
			const intensity = 1 - distFromLeft / EDGE_ZONE_PX;
			scrollDelta = -EDGE_SCROLL_SPEED * intensity;
		} else if (distFromRight < EDGE_ZONE_PX) {
			const intensity = 1 - distFromRight / EDGE_ZONE_PX;
			scrollDelta = EDGE_SCROLL_SPEED * intensity;
		}

		if (scrollDelta !== 0) {
			const currentTime = editor.playback.getCurrentTime();
			const newTime = Math.max(0, currentTime + scrollDelta);
			editor.playback.seek({ time: newTime });

			// Compensate startX so the element stays under the finger
			const pixelShift = timeToPixels({ time: Math.abs(scrollDelta) });
			if (scrollDelta > 0) {
				drag.startX -= pixelShift;
			} else {
				drag.startX += pixelShift;
			}
			drag.offsetX = drag.currentTouchX - drag.startX;

			if (drag.elementNode) {
				drag.elementNode.style.transform = `translateX(${drag.offsetX}px)`;
			}
		}

		drag.autoScrollRaf = requestAnimationFrame(runAutoScroll);
	}, [containerRef, editor.playback, timeToPixels]);

	const handleTouchStart = useCallback(
		({
			event,
			elementId,
			startTime,
		}: {
			event: React.TouchEvent;
			elementId: string;
			startTime: number;
		}) => {
			const touch = event.touches[0];
			const drag = dragRef.current;

			clearLongPressTimer();
			stopAutoScroll();
			drag.elementId = elementId;
			drag.startX = touch.clientX;
			drag.currentTouchX = touch.clientX;
			drag.offsetX = 0;
			drag.originalStartTime = startTime;
			drag.elementNode = elementRefsMap.current.get(elementId) ?? null;
			drag.active = false;
			drag.moved = false;

			drag.longPressTimer = setTimeout(() => {
				drag.active = true;
				onDragActiveChange?.({ active: true });
				navigator.vibrate?.(50);

				// Prevent page scroll while dragging
				document.addEventListener("touchmove", preventPageScroll, {
					passive: false,
				});

				if (drag.elementNode) {
					drag.elementNode.style.zIndex = "50";
					drag.elementNode.style.opacity = "0.85";
					drag.elementNode.style.boxShadow = "0 10px 25px -5px rgba(0,0,0,0.3)";
				}

				selectElement({ trackId: track.id, elementId });

				// Start edge auto-scroll loop
				drag.autoScrollRaf = requestAnimationFrame(runAutoScroll);
			}, LONG_PRESS_MS);
		},
		[
			clearLongPressTimer,
			stopAutoScroll,
			preventPageScroll,
			onDragActiveChange,
			selectElement,
			track.id,
			runAutoScroll,
		],
	);

	const handleTouchMove = useCallback(
		({ event }: { event: React.TouchEvent }) => {
			const drag = dragRef.current;
			const touch = event.touches[0];
			drag.currentTouchX = touch.clientX;
			const deltaX = touch.clientX - drag.startX;

			if (!drag.active && Math.abs(deltaX) > DRAG_MOVE_THRESHOLD) {
				clearLongPressTimer();
				drag.moved = true;
				return;
			}

			if (!drag.active) return;

			drag.offsetX = deltaX;
			drag.moved = true;

			if (drag.elementNode) {
				drag.elementNode.style.transform = `translateX(${deltaX}px)`;
			}
		},
		[clearLongPressTimer],
	);

	const handleTouchEnd = useCallback(() => {
		const drag = dragRef.current;

		if (drag.active && drag.moved && drag.elementId) {
			const timeDelta = pixelsToTime({ pixels: drag.offsetX });
			// 主軌往右拖時，用片段的尾端判斷過了哪一段的中間；只看開頭的話，要多拖一整段的長度才會換過去
			const packs = track.type === "video" && track.isMain && useTimelineStore.getState().rippleEditingEnabled;
			const tail = packs && timeDelta > 0 ? (track.elements.find((e) => e.id === drag.elementId)?.duration ?? 0) : 0;
			const newStartTime = Math.max(0, drag.originalStartTime + timeDelta + tail);

			editor.timeline.moveElement({
				sourceTrackId: track.id,
				targetTrackId: track.id,
				elementId: drag.elementId,
				newStartTime,
			});
		}

		const wasDragging = drag.active;
		resetDrag();

		if (wasDragging) {
			onDragActiveChange?.({ active: false });
		}
	}, [editor.timeline, track, pixelsToTime, resetDrag, onDragActiveChange]);

	useEffect(() => {
		return () => {
			clearLongPressTimer();
			stopAutoScroll();
		};
	}, [clearLongPressTimer, stopAutoScroll]);

	return (
		<div className="relative w-full" style={{ height: TRACK_HEIGHT[track.type] }}>
			{track.elements.map((element) => {
				const left = timeToPixels({ time: element.startTime });
				const width = timeToPixels({ time: element.duration });
				const selected = isElementSelected({
					trackId: track.id,
					elementId: element.id,
				});

				const thumbnailUrl =
					element.type === "image" || element.type === "video"
						? mediaAssets.find((a) => a.id === element.mediaId)?.thumbnailUrl
						: undefined;

				const isVideoTrack = track.type === "video";

				return (
					<button
						key={element.id}
						ref={(node) => {
							if (node) {
								elementRefsMap.current.set(element.id, node);
							} else {
								elementRefsMap.current.delete(element.id);
							}
						}}
						type="button"
						className={cn(
							"absolute top-0 flex items-center gap-1.5 overflow-hidden rounded-md px-2 text-xs text-white",
							isVideoTrack ? "bg-[#4b4844] border border-background" : trackColor,
							selected && "ring-primary ring-2",
						)}
						style={{
							left,
							width: Math.max(width, 4),
							height: TRACK_HEIGHT[track.type],
							...(thumbnailUrl && element.type === "video" ? { backgroundImage: `linear-gradient(rgb(0 0 0/.35),rgb(0 0 0/.35)), url(${thumbnailUrl})`, backgroundSize: "auto 100%" } : {}),
						}}
						onClick={() => {
							if (dragRef.current.moved) return;
							if (selected) {
								setSheet("clip");
							} else {
								selectElement({
									trackId: track.id,
									elementId: element.id,
								});
							}
						}}
						onKeyDown={(event) => {
							if (event.key === "Enter" || event.key === " ") {
								selectElement({
									trackId: track.id,
									elementId: element.id,
								});
							}
						}}
						onTouchStart={(event) => {
							event.stopPropagation();
							handleTouchStart({
								event,
								elementId: element.id,
								startTime: element.startTime,
							});
						}}
						onTouchMove={(event) => {
							handleTouchMove({ event });
						}}
						onTouchEnd={(event) => {
							event.stopPropagation();
							handleTouchEnd();
						}}
						onTouchCancel={(event) => {
							event.stopPropagation();
							handleTouchEnd();
						}}
					>
						<ElementContent element={element} thumbnailUrl={thumbnailUrl} />
					</button>
				);
			})}
		</div>
	);
}
