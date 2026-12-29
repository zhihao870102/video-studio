import type { CanvasRenderer } from "../canvas-renderer";
import { BaseNode } from "./base-node";

export type BlurBackgroundNodeParams = {
	blurIntensity: number;
	/** 依主軌順序排列的畫面 */
	contentNodes: BaseNode[];
};

const make = (w: number, h: number) => {
	const c = document.createElement("canvas");
	c.width = w;
	c.height = h;
	return c;
};

/** 把主軌畫面放大填滿、模糊後墊在後面。縮小再放大等於模糊，所有瀏覽器都能用。 */
export class BlurBackgroundNode extends BaseNode<BlurBackgroundNodeParams> {
	private full?: HTMLCanvasElement;
	private small?: HTMLCanvasElement;

	async render({ renderer, time }: { renderer: CanvasRenderer; time: number }): Promise<void> {
		const { width, height } = renderer;
		const span = Math.max(10, Math.round(110 / Math.max(1, this.params.blurIntensity / 3)));
		const k = span / Math.max(width, height);
		const sw = Math.max(4, Math.round(width * k));
		const sh = Math.max(4, Math.round(height * k));
		const full = renderer.layer(this.full);
		this.full = full.canvas;
		if (!this.small || this.small.width !== sw || this.small.height !== sh) this.small = make(sw, sh);
		const sctx = this.small.getContext("2d");
		if (!sctx) return;

		const original = renderer.context;
		renderer.context = full.context;
		renderer.cover = true;
		try {
			for (const node of this.params.contentNodes) await node.render({ renderer, time });
		} finally {
			renderer.context = original;
			renderer.cover = false;
		}
		sctx.imageSmoothingEnabled = true;
		sctx.imageSmoothingQuality = "high";
		sctx.clearRect(0, 0, sw, sh);
		sctx.drawImage(this.full, 0, 0, sw, sh);
		original.save();
		original.imageSmoothingEnabled = true;
		original.imageSmoothingQuality = "high";
		const m = 1.06;
		original.drawImage(this.small, (width - width * m) / 2, (height - height * m) / 2, width * m, height * m);
		original.fillStyle = "rgba(0,0,0,.28)";
		original.fillRect(0, 0, width, height);
		original.restore();
	}
}
