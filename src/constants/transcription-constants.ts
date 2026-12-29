import type { SpeechModelId } from "@/types/transcription";

export type Device = "gpu16" | "gpu" | "cpu";
type Dtype = { encoder_model: string; decoder_model_merged: string };

export const SPEECH_LANGUAGES = [
	{ value: "zh", label: "中文" }, { value: "en", label: "英文" }, { value: "ja", label: "日文" }, { value: "ko", label: "韓文" }, { value: "yue", label: "粵語" },
];

/** size 是第一次要下載的大小（MB），之後存在瀏覽器裡 */
export const SPEECH_MODELS: { id: SpeechModelId; label: string; repo: string; setup: Partial<Record<Device, { dtype: Dtype; size: number }>> }[] = [
	{ id: "fast", label: "快速", repo: "onnx-community/whisper-base", setup: {
		gpu16: { dtype: { encoder_model: "fp16", decoder_model_merged: "q4" }, size: 165 },
		gpu: { dtype: { encoder_model: "fp32", decoder_model_merged: "q4" }, size: 206 },
		cpu: { dtype: { encoder_model: "q8", decoder_model_merged: "q8" }, size: 80 } } },
	{ id: "standard", label: "標準", repo: "onnx-community/whisper-small", setup: {
		gpu16: { dtype: { encoder_model: "fp16", decoder_model_merged: "q4" }, size: 410 },
		gpu: { dtype: { encoder_model: "q4", decoder_model_merged: "q4" }, size: 300 },
		cpu: { dtype: { encoder_model: "q8", decoder_model_merged: "q8" }, size: 250 } } },
	{ id: "accurate", label: "精準", repo: "onnx-community/whisper-large-v3-turbo", setup: {
		gpu16: { dtype: { encoder_model: "q4f16", decoder_model_merged: "q4f16" }, size: 565 },
		gpu: { dtype: { encoder_model: "q4", decoder_model_merged: "q4" }, size: 760 } } },
];

export async function detectDevice(): Promise<Device> {
	try {
		const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: Set<string> } | null> } }).gpu;
		const adapter = await gpu?.requestAdapter();
		if (!adapter) return "cpu";
		return adapter.features.has("shader-f16") ? "gpu16" : "gpu";
	} catch {
		return "cpu";
	}
}
