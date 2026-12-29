import type { TCanvasSize } from "@/types/project";
export const RATIOS: { id: string; label: string; note: string; width: number; height: number }[] = [
	{ id: "9:16", label: "9:16 直式", note: "IG Reels、限時動態、Shorts", width: 1080, height: 1920 },
	{ id: "16:9", label: "16:9 橫式", note: "YouTube、電視、簡報", width: 1920, height: 1080 },
	{ id: "4:5", label: "4:5 貼文", note: "IG 直式貼文", width: 1080, height: 1350 },
	{ id: "1:1", label: "1:1 方形", note: "IG 方形貼文", width: 1080, height: 1080 },
];
export const DEFAULT_CANVAS_SIZE: TCanvasSize = { width: 1080, height: 1920 };
export const DEFAULT_FPS = 30;
export const DEFAULT_BLUR_INTENSITY = 18;
export const DEFAULT_COLOR = "#000000";
