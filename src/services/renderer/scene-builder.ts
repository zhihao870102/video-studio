import type {
	TimelineTrack,
	VideoElement,
	ImageElement,
	VideoTrack,
} from "@/types/timeline";
import type { MediaAsset } from "@/types/assets";
import { RootNode } from "./nodes/root-node";
import { VideoNode } from "./nodes/video-node";
import { ImageNode } from "./nodes/image-node";
import { TextNode } from "./nodes/text-node";
import { ColorNode } from "./nodes/color-node";
import { BlurBackgroundNode } from "./nodes/blur-background-node";
import { VideoTrackNode, type TrackClip } from "./nodes/transition-node";
import type { BaseNode } from "./nodes/base-node";
import type { TBackground, TCanvasSize } from "@/types/project";
import { DEFAULT_BLUR_INTENSITY } from "@/constants/project-constants";
import { isMainTrack } from "@/lib/timeline";
import { isBottomAlignedSubtitleText } from "@/lib/timeline/text-utils";

export type BuildSceneParams = {
	canvasSize: TCanvasSize;
	fitCanvasSize: TCanvasSize;
	tracks: TimelineTrack[];
	mediaAssets: MediaAsset[];
	duration: number;
	background: TBackground;
};

function buildVisualElementNode({
	element,
	mediaMap,
	fitCanvasSize,
	decoderKey,
	headroom,
	tailroom,
}: {
	element: VideoElement | ImageElement;
	mediaMap: Map<string, MediaAsset>;
	fitCanvasSize: TCanvasSize;
	decoderKey: string;
	headroom: number;
	tailroom: number;
}): BaseNode | null {
	const mediaAsset = mediaMap.get(element.mediaId);
	if (!mediaAsset?.file || !mediaAsset?.url) {
		return null;
	}

	if (mediaAsset.type === "video") {
		const videoElement = element as VideoElement;
		return new VideoNode({
			mediaId: mediaAsset.id,
			url: mediaAsset.url,
			file: mediaAsset.file,
			duration: element.duration,
			timeOffset: element.startTime,
			trimStart: element.trimStart,
			trimEnd: element.trimEnd,
			transform: element.transform,
			opacity: element.opacity,
			fitCanvasSize,
			look: element.look,
			decoderKey,
			headroom,
			tailroom,
			sourceDuration: mediaAsset.duration,
			playbackRate: videoElement.playbackRate,
			reversed: videoElement.reversed,
		});
	}

	if (mediaAsset.type === "image") {
		return new ImageNode({
			url: mediaAsset.url,
			duration: element.duration,
			timeOffset: element.startTime,
			trimStart: element.trimStart,
			trimEnd: element.trimEnd,
			transform: element.transform,
			opacity: element.opacity,
			fitCanvasSize,
			look: element.look,
			headroom,
			tailroom,
		});
	}

	return null;
}

export function buildScene(params: BuildSceneParams) {
	const {
		tracks,
		mediaAssets,
		duration,
		canvasSize,
		fitCanvasSize,
		background,
	} = params;

	const rootNode = new RootNode({ duration });
	const mediaMap = new Map(mediaAssets.map((m) => [m.id, m]));

	const visibleTracks = tracks.filter(
		(track) => !("hidden" in track && track.hidden),
	);

	const orderedTracksTopToBottom = [
		...visibleTracks.filter((track) => !isMainTrack(track)),
		...visibleTracks.filter((track) => isMainTrack(track)),
	];

	const orderedTracksBottomToTop = orderedTracksTopToBottom.slice().reverse();

	const contentNodes: BaseNode[] = [];
	let mainNode: BaseNode | null = null;

	for (const track of orderedTracksBottomToTop) {
		const elements = track.elements
			.filter((element) => !("hidden" in element && element.hidden))
			.slice()
			.sort((a, b) => {
				if (a.startTime !== b.startTime) return a.startTime - b.startTime;
				return a.id.localeCompare(b.id);
			});

		if (track.type === "video") {
			const videoTrack = track as VideoTrack;
			const visualElements = elements as (VideoElement | ImageElement)[];
			const cuts = videoTrack.transitions ?? [];
			const clips: TrackClip[] = [];
			visualElements.forEach((element, index) => {
				const next = visualElements[index + 1];
				const prev = visualElements[index - 1];
				const cutOut = next && cuts.find((c) => c.fromElementId === element.id && c.toElementId === next.id);
				const cutIn = prev && cuts.find((c) => c.fromElementId === prev.id && c.toElementId === element.id);
				const node = buildVisualElementNode({
					element,
					mediaMap,
					fitCanvasSize,
					decoderKey: `${track.id}${index % 2}`,
					headroom: cutIn ? cutIn.duration / 2 : 0,
					tailroom: cutOut ? cutOut.duration / 2 : 0,
				});
				if (node) clips.push({ node, start: element.startTime, end: element.startTime + element.duration, cutOut: cutOut ? { type: cutOut.type, duration: Math.min(cutOut.duration, element.duration, next.duration) } : null });
			});
			const trackNode = new VideoTrackNode({ clips });
			if (isMainTrack(track)) mainNode = trackNode;
			contentNodes.push(trackNode);
			continue;
		}

		for (const element of elements) {
			if (element.type === "text") {
				const textBaseline = isBottomAlignedSubtitleText({ element })
					? "bottom"
					: "middle";
				contentNodes.push(
					new TextNode({
						...element,
						canvasCenter: {
							x: canvasSize.width / 2,
							y: canvasSize.height / 2,
						},
						canvasHeight: canvasSize.height,
						canvasWidth: canvasSize.width,
						textBaseline,
					}),
				);
			}
		}
	}

	if (background.type === "blur") {
		rootNode.add(
			new BlurBackgroundNode({
				blurIntensity: background.blurIntensity ?? DEFAULT_BLUR_INTENSITY,
				contentNodes: mainNode ? [mainNode] : [],
			}),
		);
		for (const node of contentNodes) {
			rootNode.add(node);
		}
	} else {
		if (background.type === "color" && background.color !== "transparent") {
			rootNode.add(new ColorNode({ color: background.color }));
		}
		for (const node of contentNodes) {
			rootNode.add(node);
		}
	}

	return rootNode;
}
