export interface FontOption { value: string; label: string }
/** 都是可商用的開放字型，由 Google Fonts 提供，用到才下載 */
export const FONT_OPTIONS: FontOption[] = [
	{ value: "Noto Sans TC", label: "思源黑體" },
	{ value: "Huninn", label: "粉圓體" },
	{ value: "Noto Serif TC", label: "思源宋體" },
	{ value: "LXGW WenKai TC", label: "霞鶩文楷" },
	{ value: "Iansui", label: "芫荽手寫" },
	{ value: "WDXL Lubrifont TC", label: "潤植家油印體" },
	{ value: "Chiron Hei HK", label: "昭源黑體" },
];
export const DEFAULT_FONT = "Noto Sans TC";
export type FontFamily = string;
