import { env, pipeline, WhisperTextStreamer, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";
import { alignToVoice } from "@/lib/captions/align";
import type { Segment } from "@/types/transcription";

export type WorkerIn =
	| { type: "load"; key: string; repo: string; dtype: Record<string, string>; device: "webgpu" | "wasm"; ort: string }
	| { type: "run"; audio: Float32Array; language: string };
export type WorkerOut =
	| { type: "loading"; loaded: number; total: number }
	| { type: "ready" }
	| { type: "progress"; done: number; text: string }
	| { type: "done"; segments: Segment[] }
	| { type: "error"; message: string };

const post = (m: WorkerOut) => (self as unknown as Worker).postMessage(m);
let asr: AutomaticSpeechRecognitionPipeline | null = null;
let loadedKey = "";

const RATE = 16000;
const CHUNK = 28;

/** 切在安靜的地方，一句話才不會被切成兩半。整段太安靜就跳過，避免辨識出不存在的句子。 */
function splitAudio(audio: Float32Array): { start: number; data: Float32Array }[] {
	const win = RATE / 20;
	const levels: number[] = [];
	for (let i = 0; i < audio.length; i += win) {
		let sum = 0;
		const end = Math.min(audio.length, i + win);
		for (let j = i; j < end; j++) sum += audio[j] * audio[j];
		levels.push(Math.sqrt(sum / Math.max(1, end - i)));
	}
	const sorted = [...levels].sort((a, b) => a - b);
	const peak = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
	const gate = Math.max(0.004, peak * 0.06);
	const out: { start: number; data: Float32Array }[] = [];
	let at = 0;
	const per = 20;
	while (at < levels.length) {
		while (at < levels.length && levels[at] < gate) at++;
		if (at >= levels.length) break;
		const from = Math.max(0, at - 4);
		let to = Math.min(levels.length, from + CHUNK * per);
		if (to < levels.length) {
			let best = to;
			let low = Number.POSITIVE_INFINITY;
			for (let i = to; i > from + CHUNK * per * 0.55; i--) {
				const v = (levels[i] ?? 0) + (levels[i - 1] ?? 0) + (levels[i - 2] ?? 0);
				if (v < low * 0.98) { low = v; best = i - 1; }
			}
			to = best;
		}
		out.push({ start: (from * win) / RATE, data: audio.subarray(from * win, Math.min(audio.length, to * win)) });
		at = to;
	}
	return out;
}

self.onmessage = async (event: MessageEvent<WorkerIn>) => {
	const m = event.data;
	try {
		if (m.type === "load") {
			if (asr && loadedKey === m.key) return post({ type: "ready" });
			await asr?.dispose();
			asr = null;
			env.allowLocalModels = false;
			const wasm = env.backends.onnx.wasm;
			if (wasm) {
				wasm.wasmPaths = m.ort;
				wasm.numThreads = self.crossOriginIsolated ? Math.min(8, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)) : 1;
			}
			const files = new Map<string, { loaded: number; total: number }>();
			let last = 0;
			asr = (await pipeline("automatic-speech-recognition", m.repo, {
				dtype: m.dtype as never,
				device: m.device,
				progress_callback: (p: { status?: string; file?: string; loaded?: number; total?: number }) => {
					if (p.status !== "progress" || !p.file || !p.total) return;
					files.set(p.file, { loaded: p.loaded ?? 0, total: p.total });
					if (Date.now() - last < 200) return;
					last = Date.now();
					let loaded = 0;
					let total = 0;
					for (const f of files.values()) { loaded += f.loaded; total += f.total; }
					post({ type: "loading", loaded, total });
				},
			})) as unknown as AutomaticSpeechRecognitionPipeline;
			loadedKey = m.key;
			post({ type: "ready" });
			return;
		}
		if (!asr) throw new Error("辨識模型尚未載入");
		const parts = splitAudio(m.audio);
		const segments: Segment[] = [];
		for (let i = 0; i < parts.length; i++) {
			const part = parts[i];
			const length = part.data.length / RATE;
			let text = "";
			const streamer = new WhisperTextStreamer(asr.tokenizer as never, {
				callback_function: (t: string) => { text += t; post({ type: "progress", done: i / parts.length, text }); },
			});
			const result = await asr(part.data, { language: m.language, task: "transcribe", return_timestamps: true, streamer } as never);
			const r = (Array.isArray(result) ? result[0] : result) as { text: string; chunks?: { text: string; timestamp: [number, number | null] }[] };
			const chunks = r.chunks?.length ? r.chunks : [{ text: r.text, timestamp: [0, length] as [number, number] }];
			for (const c of chunks) {
				const start = Math.min(length, c.timestamp[0] ?? 0);
				const end = Math.min(length, c.timestamp[1] ?? length);
				if (c.text.trim() && end > start) segments.push({ text: c.text.trim(), start: part.start + start, end: part.start + end });
			}
			post({ type: "progress", done: (i + 1) / parts.length, text });
		}
		post({ type: "done", segments: alignToVoice(segments, m.audio, RATE) });
	} catch (error) {
		if (m.type === "load") { asr = null; loadedKey = ""; }
		post({ type: "error", message: error instanceof Error ? error.message : String(error) });
	}
};
