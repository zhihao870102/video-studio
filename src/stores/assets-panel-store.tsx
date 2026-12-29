import { create } from "zustand";
import { ArrowRightDoubleIcon, ClosedCaptionIcon, ColorsIcon, DashedLine02Icon, Folder03Icon, MusicNote03Icon, TextIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

export type Tab = "media" | "audio" | "text" | "captions" | "transitions" | "filters" | "canvas";
export const TABS: { key: Tab; label: string; icon: IconSvgElement }[] = [
	{ key: "media", label: "素材", icon: Folder03Icon },
	{ key: "audio", label: "配樂", icon: MusicNote03Icon },
	{ key: "text", label: "文字", icon: TextIcon },
	{ key: "captions", label: "字幕", icon: ClosedCaptionIcon },
	{ key: "transitions", label: "轉場", icon: ArrowRightDoubleIcon },
	{ key: "filters", label: "濾鏡", icon: ColorsIcon },
	{ key: "canvas", label: "畫面", icon: DashedLine02Icon },
];

interface Store {
	activeTab: Tab;
	setActiveTab: (tab: Tab) => void;
	/** 手機版：從下方滑出的面板 */
	sheet: Tab | "clip" | null;
	setSheet: (sheet: Store["sheet"]) => void;
	exportOpen: boolean;
	setExportOpen: (open: boolean) => void;
	help: null | "tour" | "guide";
	setHelp: (help: Store["help"]) => void;
	requestRevealMedia: (mediaId: string) => void;
}

export const useAssetsPanelStore = create<Store>((set) => ({
	activeTab: "media",
	setActiveTab: (activeTab) => set({ activeTab }),
	sheet: null,
	setSheet: (sheet) => set({ sheet }),
	exportOpen: false,
	setExportOpen: (exportOpen) => set({ exportOpen }),
	help: null,
	setHelp: (help) => set({ help }),
	requestRevealMedia: () => set({ activeTab: "media" }),
}));
