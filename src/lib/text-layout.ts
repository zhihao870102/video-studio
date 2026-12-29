import { FONT_SIZE_SCALE_REFERENCE } from "@/constants/text-constants";
import { loadFontCss } from "@/lib/webfonts";
import type { TextElement } from "@/types/timeline";

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const LINE = 1.36;
/** 沒有手動設定寬度時，文字最多佔畫面寬度的比例，超過自動換行 */
const AUTO_WIDTH = 0.88;

/** 字級以畫面短邊為準，直式和橫式的字看起來一樣大 */
export const textScale = (width: number, height: number) => Math.min(width, height) / FONT_SIZE_SCALE_REFERENCE;

export function getTextFont({ element, scaledFontSize }: { element: Pick<TextElement, "fontWeight" | "fontStyle" | "fontFamily">; scaledFontSize: number }): string {
	const style = element.fontStyle === "italic" ? "italic " : "";
	return `${style}${element.fontWeight === "bold" ? 700 : 400} ${scaledFontSize}px "${element.fontFamily}", "Noto Sans TC", "Microsoft JhengHei", sans-serif`;
}

const NO_START = new Set("，。、！？；：）」』】〉》…·,.!?;:)]}%”’");

function wrap(ctx: Ctx, text: string, max: number): string[] {
	const out: string[] = [];
	for (const para of text.split("\n")) {
		// 英文以單字為單位，中文以字為單位；標點不放在行首
		const tokens = para.match(/[A-Za-z0-9'’\-_.@#&]+|\s+|[^\sA-Za-z0-9]/gu) ?? [];
		let line = "";
		for (const token of tokens) {
			const next = line + token;
			if (line.trim() && ctx.measureText(next.trimEnd()).width > max && !NO_START.has(token)) {
				out.push(line.trimEnd());
				line = token.trim() ? token : "";
			} else line = next;
		}
		out.push(line.trimEnd());
	}
	return out;
}

export function layoutText({ ctx, element, width, height }: { ctx: Ctx; element: TextElement; width: number; height: number }) {
	const k = textScale(width, height);
	const size = element.fontSize * k;
	ctx.font = getTextFont({ element, scaledFontSize: size });
	const box = element.boxWidth && element.boxWidth > 0 ? element.boxWidth * k : 0;
	const lines = wrap(ctx, element.content, box || (width * AUTO_WIDTH) / Math.max(0.2, element.transform.scale));
	const widths = lines.map((l) => ctx.measureText(l).width);
	return { size, lines, widths, lineHeight: size * LINE, blockWidth: box || Math.max(1, ...widths), blockHeight: lines.length * size * LINE };
}

const ready = new Map<string, Promise<unknown> | true>();
/** 網路字型依文字內容分段下載，畫到影片前要先確定用到的字都到齊。 */
export async function ensureFont(element: Pick<TextElement, "fontWeight" | "fontStyle" | "fontFamily" | "content">): Promise<void> {
	if (!document.fonts?.load) return;
	const key = `${element.fontFamily}|${element.fontWeight}|${element.content}`;
	const known = ready.get(key);
	if (known === true) return;
	const job = known ?? Promise.race([
		loadFontCss(element.fontFamily).then(() => document.fonts.load(getTextFont({ element, scaledFontSize: 40 }), element.content || "字")).catch(() => undefined),
		new Promise((r) => setTimeout(r, 6000)),
	]).then(() => { ready.set(key, true); });
	if (!known) ready.set(key, job);
	if (ready.size > 3000) ready.clear();
	await job;
}
