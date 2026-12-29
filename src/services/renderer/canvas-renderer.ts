import type { BaseNode } from "./nodes/base-node";

type Ctx = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

/** width、height 是影片座標；實際畫布大小 = 座標 × ratio，預覽用小的比較順，匯出 4K 用大的才清楚。 */
export class CanvasRenderer {
	readonly canvas: HTMLCanvasElement;
	readonly width: number;
	readonly height: number;
	readonly fps: number;
	readonly ratio: number;
	context: Ctx;
	/** 模糊背景用：畫面改成填滿整個畫布，忽略位置與縮放 */
	cover = false;

	constructor({ width, height, fps, ratio = 1, quality = "low" }: { width: number; height: number; fps: number; ratio?: number; quality?: ImageSmoothingQuality }) {
		this.width = width;
		this.height = height;
		this.fps = fps;
		this.ratio = ratio;
		this.canvas = document.createElement("canvas");
		this.canvas.width = Math.max(2, Math.round(width * ratio));
		this.canvas.height = Math.max(2, Math.round(height * ratio));
		const context = this.canvas.getContext("2d");
		if (!context) throw new Error("這個瀏覽器無法建立畫布");
		context.imageSmoothingEnabled = true;
		context.imageSmoothingQuality = quality;
		this.context = context;
	}

	/** 建立或沿用一張同尺寸的暫存畫布，座標系和主畫布一致 */
	layer(reuse?: HTMLCanvasElement): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
		const canvas = reuse && reuse.width === this.canvas.width && reuse.height === this.canvas.height ? reuse : document.createElement("canvas");
		if (canvas !== reuse) {
			canvas.width = this.canvas.width;
			canvas.height = this.canvas.height;
		}
		const context = canvas.getContext("2d");
		if (!context) throw new Error("這個瀏覽器無法建立畫布");
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.clearRect(0, 0, canvas.width, canvas.height);
		context.scale(canvas.width / this.width, canvas.height / this.height);
		return { canvas, context };
	}

	async render({ node, time }: { node: BaseNode; time: number }) {
		const ctx = this.context;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.globalAlpha = 1;
		ctx.fillStyle = "black";
		ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
		ctx.scale(this.canvas.width / this.width, this.canvas.height / this.height);
		await node.render({ renderer: this, time });
	}

	async renderToCanvas({ node, time, targetCanvas }: { node: BaseNode; time: number; targetCanvas: HTMLCanvasElement }) {
		await this.render({ node, time });
		targetCanvas.getContext("2d")?.drawImage(this.canvas, 0, 0, targetCanvas.width, targetCanvas.height);
	}
}
