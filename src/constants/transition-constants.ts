import type { TransitionType } from "@/types/timeline";
export interface TransitionPreset { type: TransitionType; label: string }
export const TRANSITION_PRESETS: TransitionPreset[] = [
	{ type: "dissolve", label: "疊化" }, { type: "fade", label: "黑場" },
	{ type: "slide-left", label: "左推" }, { type: "slide-right", label: "右推" },
	{ type: "slide-up", label: "上推" }, { type: "slide-down", label: "下推" },
	{ type: "wipe-left", label: "向左擦" }, { type: "wipe-right", label: "向右擦" },
	{ type: "wipe-up", label: "向上擦" }, { type: "wipe-down", label: "向下擦" },
	{ type: "zoom-in", label: "推近" }, { type: "zoom-out", label: "拉遠" },
];
export const DEFAULT_TRANSITION_DURATION = 0.6;
