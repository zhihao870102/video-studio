import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SpeechModelId } from "@/types/transcription";
import { DEFAULT_CAPTION_LOOK, type CaptionLook } from "@/lib/captions/insert";

interface Store {
	model: SpeechModelId | null; language: string; look: CaptionLook; perLine: number | null;
	set: (patch: Partial<Pick<Store, "model" | "language" | "look" | "perLine">>) => void;
	/** 執行中的狀態，不寫入瀏覽器 */
	status: null | { text: string; percent: number | null; preview?: string };
	error: string | null;
}
export const useCaptionStore = create<Store>()(persist((set) => ({ model: null, language: "zh", look: DEFAULT_CAPTION_LOOK, perLine: null, set, status: null, error: null }), {
	name: "video-studio-captions", partialize: (s) => ({ model: s.model, language: s.language, look: s.look, perLine: s.perLine }),
}));
