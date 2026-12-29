import type { CanvasRenderer } from "../canvas-renderer";
import { BaseNode } from "./base-node";
import type { TransitionType } from "@/types/timeline";

export interface TrackClip {
	node: BaseNode;
	start: number;
	end: number;
	/** 和下一段之間的轉場 */
	cutOut: { type: TransitionType; duration: number } | null;
}

/** 一整條影片軌。每個接縫各自處理轉場，連續好幾段都有轉場也能正常播放。 */
export class VideoTrackNode extends BaseNode<{ clips: TrackClip[] }> {
	private a?: HTMLCanvasElement;
	private b?: HTMLCanvasElement;

	async render({ renderer, time }: { renderer: CanvasRenderer; time: number }): Promise<void> {
		const { clips } = this.params;
		for (let i = 0; i < clips.length - 1; i++) {
			const cut = clips[i].cutOut;
			if (!cut) continue;
			const start = clips[i].end - cut.duration / 2;
			if (time < start || time >= start + cut.duration) continue;
			const { width, height } = renderer;
			const original = renderer.context;
			try {
				const a = renderer.layer(this.a);
				this.a = a.canvas;
				renderer.context = a.context;
				await clips[i].node.render({ renderer, time });
				const b = renderer.layer(this.b);
				this.b = b.canvas;
				renderer.context = b.context;
				await clips[i + 1].node.render({ renderer, time });
			} finally {
				renderer.context = original;
			}
			applyTransition({
				context: original,
				canvasA: this.a as HTMLCanvasElement,
				canvasB: this.b as HTMLCanvasElement,
				width,
				height,
				progress: (time - start) / cut.duration,
				type: cut.type,
			});
			return;
		}
		for (const clip of clips) {
			if (time >= clip.start - 1e-4 && time < clip.end - 1e-4) await clip.node.render({ renderer, time });
		}
	}
}

function applyTransition({
	context,
	canvasA,
	canvasB,
	width,
	height,
	progress,
	type,
}: {
	context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
	canvasA: OffscreenCanvas | HTMLCanvasElement;
	canvasB: OffscreenCanvas | HTMLCanvasElement;
	width: number;
	height: number;
	progress: number;
	type: TransitionType;
}): void {
	const source = { canvasA, canvasB } as const;

	switch (type) {
		case "fade":
			applyFade({ context, ...source, width, height, progress });
			break;
		case "dissolve":
			applyDissolve({ context, ...source, width, height, progress });
			break;
		case "wipe-left":
			applyWipe({ context, ...source, width, height, progress, direction: "left" });
			break;
		case "wipe-right":
			applyWipe({ context, ...source, width, height, progress, direction: "right" });
			break;
		case "wipe-up":
			applyWipe({ context, ...source, width, height, progress, direction: "up" });
			break;
		case "wipe-down":
			applyWipe({ context, ...source, width, height, progress, direction: "down" });
			break;
		case "slide-left":
			applySlide({ context, ...source, width, height, progress, direction: "left" });
			break;
		case "slide-right":
			applySlide({ context, ...source, width, height, progress, direction: "right" });
			break;
		case "slide-up":
			applySlide({ context, ...source, width, height, progress, direction: "up" });
			break;
		case "slide-down":
			applySlide({ context, ...source, width, height, progress, direction: "down" });
			break;
		case "zoom-in":
			applyZoom({ context, ...source, width, height, progress, direction: "in" });
			break;
		case "zoom-out":
			applyZoom({ context, ...source, width, height, progress, direction: "out" });
			break;
		default:
			applyFade({ context, ...source, width, height, progress });
	}
}

type TransitionContext = {
	context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
	canvasA: OffscreenCanvas | HTMLCanvasElement;
	canvasB: OffscreenCanvas | HTMLCanvasElement;
	width: number;
	height: number;
	progress: number;
};

function applyFade({ context, canvasA, canvasB, width, height, progress }: TransitionContext): void {
	// 淡出到黑再淡入
	context.save();
	context.fillStyle = "#000";
	context.fillRect(0, 0, width, height);
	context.globalAlpha = Math.abs(progress - 0.5) * 2;
	context.drawImage((progress < 0.5 ? canvasA : canvasB) as CanvasImageSource, 0, 0, width, height);
	context.restore();
}

function applyDissolve({ context, canvasA, canvasB, width, height, progress }: TransitionContext): void {
	// smooth dissolve with eased alpha
	const eased = progress * progress * (3 - 2 * progress);
	context.save();
	context.globalAlpha = 1;
	context.drawImage(canvasA as CanvasImageSource, 0, 0, width, height);
	context.globalAlpha = eased;
	context.drawImage(canvasB as CanvasImageSource, 0, 0, width, height);
	context.restore();
}

function applyWipe({
	context,
	canvasA,
	canvasB,
	width,
	height,
	progress,
	direction,
}: TransitionContext & { direction: "left" | "right" | "up" | "down" }): void {
	context.save();
	context.drawImage(canvasA as CanvasImageSource, 0, 0, width, height);

	context.save();
	context.beginPath();

	switch (direction) {
		case "left":
			context.rect(width * (1 - progress), 0, width * progress, height);
			break;
		case "right":
			context.rect(0, 0, width * progress, height);
			break;
		case "up":
			context.rect(0, height * (1 - progress), width, height * progress);
			break;
		case "down":
			context.rect(0, 0, width, height * progress);
			break;
	}

	context.clip();
	context.drawImage(canvasB as CanvasImageSource, 0, 0, width, height);
	context.restore();
	context.restore();
}

function applySlide({
	context,
	canvasA,
	canvasB,
	width,
	height,
	progress,
	direction,
}: TransitionContext & { direction: "left" | "right" | "up" | "down" }): void {
	context.save();

	let offsetX = 0;
	let offsetY = 0;

	switch (direction) {
		case "left":
			offsetX = -width * progress;
			break;
		case "right":
			offsetX = width * progress;
			break;
		case "up":
			offsetY = -height * progress;
			break;
		case "down":
			offsetY = height * progress;
			break;
	}

	context.drawImage(canvasA as CanvasImageSource, offsetX, offsetY, width, height);

	switch (direction) {
		case "left":
			context.drawImage(canvasB as CanvasImageSource, width + offsetX, offsetY, width, height);
			break;
		case "right":
			context.drawImage(canvasB as CanvasImageSource, -width + offsetX, offsetY, width, height);
			break;
		case "up":
			context.drawImage(canvasB as CanvasImageSource, offsetX, height + offsetY, width, height);
			break;
		case "down":
			context.drawImage(canvasB as CanvasImageSource, offsetX, -height + offsetY, width, height);
			break;
	}

	context.restore();
}

function applyZoom({
	context,
	canvasA,
	canvasB,
	width,
	height,
	progress,
	direction,
}: TransitionContext & { direction: "in" | "out" }): void {
	context.save();

	if (direction === "in") {
		const scale = 1 + progress * 0.5;
		const scaledWidth = width * scale;
		const scaledHeight = height * scale;
		const offsetX = (width - scaledWidth) / 2;
		const offsetY = (height - scaledHeight) / 2;

		context.globalAlpha = 1 - progress;
		context.drawImage(canvasA as CanvasImageSource, offsetX, offsetY, scaledWidth, scaledHeight);
		context.globalAlpha = progress;
		context.drawImage(canvasB as CanvasImageSource, 0, 0, width, height);
	} else {
		const scale = 1 - progress * 0.5;
		const scaledWidth = width * scale;
		const scaledHeight = height * scale;
		const offsetX = (width - scaledWidth) / 2;
		const offsetY = (height - scaledHeight) / 2;

		context.globalAlpha = 1 - progress;
		context.drawImage(canvasA as CanvasImageSource, 0, 0, width, height);
		context.globalAlpha = progress;
		context.drawImage(canvasB as CanvasImageSource, offsetX, offsetY, scaledWidth, scaledHeight);
	}

	context.restore();
}
