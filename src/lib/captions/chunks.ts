import type { CaptionChunk, Segment } from "@/types/transcription";

const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
/** 沒人說話時，辨識模型常憑空寫出這些片尾字幕 */
const GHOST = /(amara\.?org|字幕(由|提供|製作|志願|by)|中文字幕|請不吝(點贊|點讚|点赞)|(點贊|點讚|点赞).{0,6}(訂閱|订阅)|^(謝謝|感謝|谢谢|感谢)(觀看|收看|大家觀看|观看|收看)[。！!]?$|明鏡與點點|明镜与点点)/i;

const width = (s: string) => [...s].reduce((n, c) => n + (CJK.test(c) || /[，。！？、；：]/.test(c) ? 1 : 0.55), 0);

/** 以詞為單位切開，才不會把「東北角」斷成兩行 */
function words(text: string): string[] {
	if (typeof Intl !== "undefined" && "Segmenter" in Intl) return [...new Intl.Segmenter("zh-Hant", { granularity: "word" }).segment(text)].map((s) => s.segment);
	return text.match(/[A-Za-z0-9'’\-.]+|\s+|[^\sA-Za-z0-9]/gu) ?? [];
}

/** 依標點和字數斷句，每則字幕不超過 max 個中文字 */
export function splitText(text: string, max: number): string[] {
	const pieces = text.match(/[^，。！？、；：,.!?;:\n]+[，。！？、；：,.!?;:]*(?=\s|\n|$|[^，。！？、；：,.!?;:])/g) ?? [text];
	const out: string[] = [];
	let line = "";
	const push = () => { if (line.trim()) out.push(line.trim()); line = ""; };
	for (const raw of pieces) {
		const piece = raw.replace(/\n/g, " ");
		if (width(line + piece) <= max) { line += piece; if (/[。！？.!?]\s*$/.test(piece)) push(); continue; }
		push();
		if (width(piece) <= max) { line = piece; continue; }
		const tokens = CJK.test(piece) ? words(piece) : (piece.match(/\S+\s*/g) ?? []);
		const lines = Math.ceil(width(piece) / max);
		const target = width(piece) / lines;
		for (const token of tokens) {
			if (line && width(line + token) > Math.min(max, target + 1) && !/^[，。！？、；：,.!?;:]/.test(token)) push();
			line += token;
		}
	}
	push();
	return out;
}

export const cleanLine = (s: string) => s.replace(/[，。、；：,;:]+\s*$/u, "").replace(/\.$/, "").replace(/([\u3400-\u9fff])[，,]\s*/gu, "$1 ").trim();

export function buildCaptions(segments: Segment[], max: number): CaptionChunk[] {
	const out: CaptionChunk[] = [];
	let floor = 0;
	let last = "";
	for (const seg of segments) {
		if (GHOST.test(seg.text)) continue;
		if (seg.text === last && seg.text.length > 4) continue; // 模型卡住時會重複同一句
		last = seg.text;
		const parts = splitText(seg.text, max);
		const total = parts.reduce((n, p) => n + width(p), 0) || 1;
		let at = Math.max(floor, seg.start);
		const span = Math.max(0.3 * parts.length, seg.end - at);
		for (const part of parts) {
			const text = cleanLine(part);
			const duration = (width(part) / total) * span;
			if (text) out.push({ text, startTime: at, duration });
			at += duration;
		}
		floor = at;
	}
	// 太短的字幕延長到 0.8 秒，但不壓到下一則
	return out.map((c, i) => ({ ...c, duration: Math.min(Math.max(c.duration, 0.8), i < out.length - 1 ? Math.max(0.2, out[i + 1].startTime - c.startTime) : Infinity) }));
}

const stamp = (t: number) => {
	const ms = Math.max(0, Math.round(t * 1000));
	const p = (n: number, l = 2) => String(n).padStart(l, "0");
	return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
export const toSrt = (list: CaptionChunk[]) =>
	list.map((c, i) => `${i + 1}\n${stamp(c.startTime)} --> ${stamp(c.startTime + c.duration)}\n${c.text}\n`).join("\n");

export function parseSrt(text: string): CaptionChunk[] {
	const time = (s: string) => { const m = s.match(/(?:(\d+):)?(\d+):(\d+)[.,](\d+)/); return m ? Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(`0.${m[4]}`) : 0; };
	return text.replace(/\r/g, "").split(/\n\s*\n/).flatMap((block) => {
		const lines = block.split("\n");
		const i = lines.findIndex((l) => l.includes("-->"));
		if (i < 0) return [];
		const [a, b] = lines[i].split("-->").map(time);
		const body = lines.slice(i + 1).join("\n").replace(/<[^>]+>/g, "").trim();
		return body && b > a ? [{ text: body, startTime: a, duration: b - a }] : [];
	});
}
