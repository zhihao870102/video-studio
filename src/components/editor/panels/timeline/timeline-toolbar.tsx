import type { ReactNode } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { AlignLeftIcon, AlignRightIcon, Copy01Icon, Delete02Icon, MagnetIcon, ScissorIcon, SearchAddIcon, SearchMinusIcon, SnowIcon } from "@hugeicons/core-free-icons";
import { Slider } from "@/components/ui/slider";
import { TIMELINE_CONSTANTS } from "@/constants/timeline-constants";
import { useEditor } from "@/hooks/use-editor";
import { type TAction, invokeAction } from "@/lib/actions";
import { sliderToZoom, zoomToSlider } from "@/lib/timeline/zoom-utils";
import { useTimelineStore } from "@/stores/timeline-store";
import type { TimelineElement } from "@/types/timeline";
import { cn } from "@/utils/ui";

export function useClipTools() {
	const editor = useEditor();
	const selected = editor.selection.getSelectedElements();
	const items = editor.timeline.getElementsWithTracks({ elements: selected });
	const now = editor.playback.getCurrentTime();
	const pool: TimelineElement[] = items.length > 0 ? items.map((i) => i.element) : editor.timeline.getTracks().flatMap((t) => t.elements as TimelineElement[]);
	const inside = pool.some((e) => now > e.startTime + 0.02 && now < e.startTime + e.duration - 0.02);
	const one = items.length === 1 ? items[0].element : null;
	const packs = useTimelineStore((t) => t.rippleEditingEnabled) && !(items[0]?.track.type === "video" && !items[0].track.isMain);
	const freeze = one?.type === "video" && now >= one.startTime && now < one.startTime + one.duration;
	const tool = (action: TAction, label: string, icon: IconSvgElement, title: string, disabled: boolean) => ({ action, label, icon, title, disabled });
	return [
		tool("split", "分割", ScissorIcon, "從播放線切成兩段（S）", !inside),
		tool("split-left", "刪左邊", AlignLeftIcon, "刪掉播放線左邊這段（Q）", !inside),
		tool("split-right", "刪右邊", AlignRightIcon, "刪掉播放線右邊這段（W）", !inside),
		tool("delete-selected", "刪除", Delete02Icon, "刪除選取的片段（Delete）", items.length === 0),
		tool("duplicate-selected", "複製", Copy01Icon, "複製一份（Ctrl+D）", items.length === 0),
		tool("freeze-frame", "定格", SnowIcon, packs ? "把播放線這一格停住 3 秒，後面的片段會往後移" : "把播放線這一格停住 3 秒，疊在上面一軌", !freeze),
	];
}

export function TimelineToolbar({ zoomLevel, minZoom, setZoomLevel }: { zoomLevel: number; minZoom: number; setZoomLevel: ({ zoom }: { zoom: number }) => void }) {
	const { snappingEnabled, rippleEditingEnabled, toggleSnapping, toggleRippleEditing } = useTimelineStore();
	const tools = useClipTools();
	const zoom = (k: number) => setZoomLevel({ zoom: Math.min(TIMELINE_CONSTANTS.ZOOM_MAX, Math.max(minZoom, zoomLevel * k)) });
	return (
		<div className="bg-side scrollbar-hidden flex h-11 shrink-0 items-center gap-1 overflow-x-auto border-b px-2" data-tour="tools">
			{tools.map((t) => <Tool key={t.action} title={t.title} disabled={t.disabled} onClick={() => invokeAction(t.action as "split")}><HugeiconsIcon icon={t.icon} className="size-4" />{t.label}</Tool>)}
			<span className="flex-1" />
			<Tool title="主軌片段自動頭尾相接，刪掉一段後面會補上，字幕跟著移" pressed={rippleEditingEnabled} onClick={toggleRippleEditing}>自動補空隙</Tool>
			<Tool title="拖曳時自動貼齊播放線和其他片段（N）" pressed={snappingEnabled} onClick={toggleSnapping}><HugeiconsIcon icon={MagnetIcon} className="size-4" />對齊</Tool>
			<Tool title="縮小時間軸" onClick={() => zoom(1 / 1.7)}><HugeiconsIcon icon={SearchMinusIcon} className="size-4" /></Tool>
			<Slider className="w-24 shrink-0" aria-label="時間軸縮放" value={[zoomToSlider({ zoomLevel, minZoom })]} min={0} max={1} step={0.005} onValueChange={([v]) => setZoomLevel({ zoom: sliderToZoom({ sliderPosition: v, minZoom }) })} />
			<Tool title="放大時間軸（Ctrl＋滾輪）" onClick={() => zoom(1.7)}><HugeiconsIcon icon={SearchAddIcon} className="size-4" /></Tool>
		</div>
	);
}

function Tool({ children, title, onClick, disabled, pressed }: { children: ReactNode; title: string; onClick: () => void; disabled?: boolean; pressed?: boolean }) {
	return <button type="button" title={title} aria-label={title} aria-pressed={pressed} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); onClick(); }}
		className={cn("flex h-9 shrink-0 items-center gap-1.5 px-2 text-sm hover:bg-accent disabled:opacity-40", pressed && "bg-secondary", pressed === false && "text-muted-foreground")}>{children}</button>;
}
