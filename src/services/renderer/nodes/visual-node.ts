import type { CanvasRenderer } from "../canvas-renderer";
import { BaseNode } from "./base-node";
import { getVisualSourceTime } from "@/lib/timeline/element-utils";
import type { Look, Transform } from "@/types/timeline";
import { resolveLook } from "@/constants/look-constants";
import { gradeImage } from "../color-grade";
import type { TCanvasSize } from "@/types/project";

const VISUAL_EPSILON = 1 / 1000;

export interface VisualNodeParams {
	duration: number;
	timeOffset: number;
	trimStart: number;
	trimEnd: number;
	transform: Transform;
	opacity: number;
	fitCanvasSize?: TCanvasSize;
	playbackRate?: number;
	reversed?: boolean;
	look?: Look;
	/** 轉場時允許讀到剪掉的頭尾，畫面才不會停格 */
	headroom?: number;
	tailroom?: number;
}

export abstract class VisualNode<
	Params extends VisualNodeParams = VisualNodeParams,
> extends BaseNode<Params> {
	protected getLocalTime(time: number): number {
		return getVisualSourceTime({
			timelineTime: time,
			startTime: this.params.timeOffset,
			duration: this.params.duration,
			trimStart: this.params.trimStart,
			playbackRate: this.params.playbackRate,
			reversed: this.params.reversed,
		});
	}

	protected isInRange(time: number): boolean {
		const { timeOffset, duration, headroom = 0, tailroom = 0 } = this.params;
		return (
			time >= timeOffset - headroom - VISUAL_EPSILON &&
			time < timeOffset + duration + tailroom - VISUAL_EPSILON / 10
		);
	}

	protected renderVisual({
		renderer,
		source,
		sourceWidth,
		sourceHeight,
	}: {
		renderer: CanvasRenderer;
		source: CanvasImageSource;
		sourceWidth: number;
		sourceHeight: number;
	}): void {
		const look = resolveLook(this.params.look);
		const drawn = look
			? gradeImage({ source, width: sourceWidth, height: sourceHeight, look })
			: source;

		if (renderer.cover) {
			const k = Math.max(renderer.width / sourceWidth, renderer.height / sourceHeight);
			const w = sourceWidth * k;
			const h = sourceHeight * k;
			renderer.context.drawImage(drawn, (renderer.width - w) / 2, (renderer.height - h) / 2, w, h);
			return;
		}

		renderer.context.save();

		const { transform, opacity, fitCanvasSize } = this.params;
		const containScale = Math.min(
			(fitCanvasSize?.width ?? renderer.width) / sourceWidth,
			(fitCanvasSize?.height ?? renderer.height) / sourceHeight,
		);
		const scaledWidth = sourceWidth * containScale * transform.scale;
		const scaledHeight = sourceHeight * containScale * transform.scale;
		const x = renderer.width / 2 + transform.position.x - scaledWidth / 2;
		const y = renderer.height / 2 + transform.position.y - scaledHeight / 2;

		renderer.context.globalAlpha = opacity;

		const centerX = x + scaledWidth / 2;
		const centerY = y + scaledHeight / 2;

		const needsFlip = transform.flipX || transform.flipY;
		const needsRotate = transform.rotate !== 0;

		if (needsRotate || needsFlip) {
			renderer.context.translate(centerX, centerY);
			if (needsRotate) {
				renderer.context.rotate((transform.rotate * Math.PI) / 180);
			}
			if (needsFlip) {
				renderer.context.scale(
					transform.flipX ? -1 : 1,
					transform.flipY ? -1 : 1,
				);
			}
			renderer.context.translate(-centerX, -centerY);
		}

		renderer.context.drawImage(drawn, x, y, scaledWidth, scaledHeight);
		renderer.context.restore();
	}
}
