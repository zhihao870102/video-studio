import type { CanvasRenderer } from "../canvas-renderer";
import { BaseNode } from "./base-node";
import type { TextElement } from "@/types/timeline";
import { ensureFont, layoutText, textScale } from "@/lib/text-layout";

export type TextNodeParams = TextElement & {
	canvasCenter: { x: number; y: number };
	canvasWidth: number;
	canvasHeight: number;
	textBaseline?: CanvasTextBaseline;
};

export class TextNode extends BaseNode<TextNodeParams> {
	async render({ renderer, time }: { renderer: CanvasRenderer; time: number }) {
		const p = this.params;
		if (time < p.startTime - 1e-4 || time >= p.startTime + p.duration - 1e-4) return;
		await ensureFont(p);

		const ctx = renderer.context;
		const { canvasWidth: width, canvasHeight: height } = p;
		ctx.save();
		ctx.translate(p.transform.position.x + p.canvasCenter.x, p.transform.position.y + p.canvasCenter.y);
		if (p.transform.rotate) ctx.rotate((p.transform.rotate * Math.PI) / 180);
		if (p.transform.scale !== 1) ctx.scale(p.transform.scale, p.transform.scale);

		const { size, lines, widths, lineHeight, blockWidth, blockHeight } = layoutText({ ctx, element: p, width, height });
		const top = p.textBaseline === "bottom" ? -blockHeight : -blockHeight / 2;
		const unit = textScale(width, height) / 12; // 1080 短邊時等於 1px，描邊、陰影、內距跟著畫面大小走
		const lineX = (i: number) =>
			p.textAlign === "left" ? -blockWidth / 2 : p.textAlign === "right" ? blockWidth / 2 - widths[i] : -widths[i] / 2;

		if (p.backgroundColor && p.backgroundColor !== "transparent") {
			const padX = (p.backgroundPaddingX ?? 18) * unit;
			const padY = (p.backgroundPaddingY ?? 6) * unit;
			ctx.globalAlpha = p.opacity * (p.backgroundOpacity ?? 1);
			ctx.fillStyle = p.backgroundColor;
			ctx.beginPath();
			const x = p.boxWidth ? -blockWidth / 2 : Math.min(...lines.map((_, i) => lineX(i)));
			const w = p.boxWidth ? blockWidth : Math.max(...widths);
			ctx.roundRect(x - padX, top - padY, w + padX * 2, blockHeight + padY * 2, (p.backgroundBorderRadius ?? 0) * unit);
			ctx.fill();
		}

		ctx.globalAlpha = p.opacity;
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		ctx.lineJoin = "round";
		for (let i = 0; i < lines.length; i++) {
			const x = lineX(i);
			const y = top + i * lineHeight + lineHeight / 2 + size * 0.36;
			if (p.shadow) {
				ctx.shadowColor = p.shadow.color;
				ctx.shadowOffsetX = p.shadow.offsetX * unit;
				ctx.shadowOffsetY = p.shadow.offsetY * unit;
				ctx.shadowBlur = p.shadow.blur * unit;
			}
			if (p.stroke && p.stroke.width > 0) {
				ctx.strokeStyle = p.stroke.color;
				ctx.lineWidth = p.stroke.width * 3 * unit;
				ctx.strokeText(lines[i], x, y);
				ctx.shadowColor = "transparent";
			}
			ctx.fillStyle = p.color;
			ctx.fillText(lines[i], x, y);
			ctx.shadowColor = "transparent";
			if (p.textDecoration !== "none") {
				const ly = p.textDecoration === "underline" ? y + size * 0.14 : y - size * 0.32;
				ctx.fillRect(x, ly, widths[i], Math.max(1, size * 0.06));
			}
		}
		ctx.restore();
	}
}
