export type SpeechModelId = "fast" | "standard" | "accurate";
export interface Segment { text: string; start: number; end: number }
export interface CaptionChunk { text: string; startTime: number; duration: number }
