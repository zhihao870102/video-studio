import { detectDevice, SPEECH_MODELS } from "@/constants/transcription-constants";
import type { Segment, SpeechModelId } from "@/types/transcription";
import type { WorkerIn, WorkerOut } from "./worker";

export type SpeechStatus = { step: "download"; loaded: number; total: number } | { step: "listen"; done: number; text: string };

export class CancelledError extends Error {}

class SpeechService {
	private worker: Worker | null = null;
	private abort: ((e: Error) => void) | null = null;

	async run({ audio, language, model, onStatus }: { audio: Float32Array; language: string; model: SpeechModelId; onStatus: (s: SpeechStatus) => void }): Promise<Segment[]> {
		const device = await detectDevice();
		const spec = SPEECH_MODELS.find((m) => m.id === model) ?? SPEECH_MODELS[1];
		const setup = spec.setup[device] ?? SPEECH_MODELS[1].setup[device];
		const repo = spec.setup[device] ? spec.repo : SPEECH_MODELS[1].repo;
		if (!setup) throw new Error("這台裝置無法使用語音辨識");
		this.worker ??= new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
		const worker = this.worker;
		const ask = (msg: WorkerIn, until: WorkerOut["type"], transfer: Transferable[] = []) =>
			new Promise<WorkerOut>((resolve, reject) => {
				const finish = (fn: () => void) => { worker.removeEventListener("message", on); worker.removeEventListener("error", fail); this.abort = null; fn(); };
				const on = (e: MessageEvent<WorkerOut>) => {
					const d = e.data;
					if (d.type === "loading") onStatus({ step: "download", loaded: d.loaded, total: d.total });
					else if (d.type === "progress") onStatus({ step: "listen", done: d.done, text: d.text });
					else if (d.type === "error") finish(() => reject(new Error(d.message)));
					else if (d.type === until) finish(() => resolve(d));
				};
				const fail = (e: ErrorEvent) => finish(() => { this.reset(); reject(new Error(e.message || "辨識程式無法啟動")); });
				this.abort = (e) => finish(() => reject(e));
				worker.addEventListener("message", on);
				worker.addEventListener("error", fail);
				worker.postMessage(msg, transfer);
			});
		await ask({ type: "load", key: `${repo}|${device}`, repo, dtype: setup.dtype, device: device === "cpu" ? "wasm" : "webgpu", ort: new URL("ort/", document.baseURI).href }, "ready");
		onStatus({ step: "listen", done: 0, text: "" });
		const out = await ask({ type: "run", audio, language }, "done", [audio.buffer]);
		return out.type === "done" ? out.segments : [];
	}

	cancel() {
		const abort = this.abort;
		this.reset();
		abort?.(new CancelledError("已取消"));
	}

	private reset() {
		this.worker?.terminate();
		this.worker = null;
	}
}

export const speechService = new SpeechService();
