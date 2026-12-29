import type { Segment } from "@/types/transcription";

const STEP = 0.05;

/**
 * 辨識模型常把停頓算進下一句，字幕會比聲音早出現。
 * 依音量把每句的頭尾收到真正開口和停下的地方；背景一直有聲音時找不到停頓，就維持原樣。
 */
export function alignToVoice(segments: Segment[], audio: Float32Array, rate: number): Segment[] {
	const win = Math.round(rate * STEP);
	const level = (i: number) => {
		let sum = 0;
		const from = i * win;
		const to = Math.min(audio.length, from + win);
		for (let j = from; j < to; j++) sum += audio[j] * audio[j];
		return to > from ? Math.sqrt(sum / (to - from)) : 0;
	};
	return segments.map((seg) => {
		const a = Math.max(0, Math.floor(seg.start / STEP));
		const b = Math.min(Math.ceil(audio.length / win), Math.ceil(seg.end / STEP));
		const levels = Array.from({ length: Math.max(0, b - a) }, (_, i) => level(a + i));
		if (levels.length < 6) return seg;
		const loud = [...levels].sort((x, y) => x - y)[Math.floor(levels.length * 0.95)];
		const on = levels.map((v) => v > loud * 0.12);
		// 連續兩格以上才算開口，單一格多半是碰撞聲
		const first = on.findIndex((v, i) => v && on[i + 1]);
		let last = on.length - 1;
		while (last > 0 && !(on[last] && on[last - 1])) last--;
		if (first < 0 || last <= first) return seg;
		const start = Math.max(seg.start, (a + first) * STEP - 0.1);
		const end = Math.min(seg.end, (a + last + 1) * STEP + 0.25);
		return end - start > 0.2 ? { ...seg, start, end } : seg;
	});
}
