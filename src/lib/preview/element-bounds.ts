import type {
	TimelineElement,
	Transform,
} from "@/types/timeline";
import type { MediaAsset } from "@/types/assets";
import type { TCanvasSize } from "@/types/project";
import { layoutText } from "@/lib/text-layout";
import { isBottomAlignedSubtitleText } from "@/lib/timeline/text-utils";

export interface ElementHalfSize {
	halfWidth: number;
	halfHeight: number;
}

let measureContext: CanvasRenderingContext2D | null = null;

export function getElementHalfSize({
	element,
	transform,
	mediaMap,
	canvasWidth,
	canvasHeight,
	fitCanvasSize = { width: canvasWidth, height: canvasHeight },
}: {
	element: TimelineElement;
	transform: Transform;
	mediaMap: Map<string, MediaAsset>;
	canvasWidth: number;
	canvasHeight: number;
	fitCanvasSize?: TCanvasSize;
}): ElementHalfSize | null {
	if (element.type === "video" || element.type === "image") {
		const media = mediaMap.get(element.mediaId);
		const mediaW = media?.width || canvasWidth;
		const mediaH = media?.height || canvasHeight;
		const containScale = Math.min(
			fitCanvasSize.width / mediaW,
			fitCanvasSize.height / mediaH,
		);
		return {
			halfWidth: (mediaW * containScale * transform.scale) / 2,
			halfHeight: (mediaH * containScale * transform.scale) / 2,
		};
	}

	if (element.type === "text") {
		measureContext ??= document.createElement("canvas").getContext("2d");
		if (!measureContext) return null;
		const { blockWidth, blockHeight } = layoutText({ ctx: measureContext, element, width: canvasWidth, height: canvasHeight });
		return {
			halfWidth: (blockWidth * transform.scale) / 2,
			halfHeight: (blockHeight * transform.scale) / 2,
		};
	}

	if (element.type === "sticker") {
		const stickerSource = 200;
		const containScale = Math.min(
			canvasWidth / stickerSource,
			canvasHeight / stickerSource,
		);
		const half = (stickerSource * containScale * transform.scale) / 2;
		return { halfWidth: half, halfHeight: half };
	}

	return null;
}

/**
 * Returns the element center in absolute canvas coordinates.
 * position is relative to canvas center; this converts to absolute (0,0 = top-left).
 */
export function getElementCenterInCanvas({
	element,
	transform,
	canvasWidth,
	canvasHeight,
	halfSize,
}: {
	element: TimelineElement;
	transform: Transform;
	canvasWidth: number;
	canvasHeight: number;
	halfSize: ElementHalfSize;
}): { x: number; y: number } {
	const isBottomAlignedText =
		element.type === "text" && isBottomAlignedSubtitleText({ element });

	const centerY = isBottomAlignedText
		? canvasHeight / 2 + transform.position.y - halfSize.halfHeight
		: canvasHeight / 2 + transform.position.y;

	return {
		x: canvasWidth / 2 + transform.position.x,
		y: centerY,
	};
}
