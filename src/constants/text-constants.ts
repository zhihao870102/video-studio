import type { TextElement } from "@/types/timeline";
import { TIMELINE_CONSTANTS } from "./timeline-constants";

export const MIN_FONT_SIZE = 2;
export const MAX_FONT_SIZE = 24;
/** 字級 90 等於畫面短邊的高度 */
export const FONT_SIZE_SCALE_REFERENCE = 90;

export const DEFAULT_TEXT_ELEMENT: Omit<TextElement, "id"> = {
	type: "text", name: "文字", content: "輸入文字", fontSize: 8, fontFamily: "Noto Sans TC", color: "#ffffff", backgroundColor: "transparent",
	textAlign: "center", fontWeight: "bold", fontStyle: "normal", textDecoration: "none",
	duration: TIMELINE_CONSTANTS.DEFAULT_ELEMENT_DURATION, startTime: 0, trimStart: 0, trimEnd: 0,
	transform: { scale: 1, position: { x: 0, y: 0 }, rotate: 0 }, opacity: 1,
};

type Style = Pick<TextElement, "color" | "backgroundColor"> & Partial<Pick<TextElement, "stroke" | "shadow" | "fontWeight" | "fontFamily" | "backgroundOpacity" | "backgroundPaddingX" | "backgroundPaddingY">>;
/** 套用樣式時把沒寫到的外觀欄位清掉，避免上一個樣式殘留 */
const style = (s: Style): Style => ({ stroke: undefined, shadow: undefined, backgroundOpacity: 1, ...s });

export const TEXT_STYLES: { id: string; name: string; style: Style }[] = [
	{ id: "stroke", name: "白字黑邊", style: style({ color: "#ffffff", backgroundColor: "transparent", stroke: { color: "#1c1c1c", width: 3 }, fontWeight: "bold" }) },
	{ id: "shadow", name: "白字柔影", style: style({ color: "#ffffff", backgroundColor: "transparent", shadow: { color: "rgba(0,0,0,.75)", offsetX: 0, offsetY: 2, blur: 12 }, fontWeight: "bold" }) },
	{ id: "bar", name: "黑底白字", style: style({ color: "#ffffff", backgroundColor: "#141414", backgroundOpacity: 0.72, fontWeight: "normal" }) },
	{ id: "paper", name: "白底黑字", style: style({ color: "#262626", backgroundColor: "#f6f4ee", backgroundOpacity: 0.95, fontWeight: "bold" }) },
	{ id: "straw", name: "麥稈黃", style: style({ color: "#ffe39a", backgroundColor: "transparent", stroke: { color: "#2b2416", width: 3 }, fontWeight: "bold" }) },
	{ id: "plain", name: "純白細字", style: style({ color: "#ffffff", backgroundColor: "transparent", fontWeight: "normal" }) },
];

export const TITLE_TEMPLATES: { id: string; name: string; sample: string; y: number; patch: Partial<TextElement> }[] = [
	{ id: "title", name: "大標題", sample: "旅行標題", y: 0, patch: { fontSize: 13, ...TEXT_STYLES[1].style, fontFamily: "Huninn", fontWeight: "normal" } },
	{ id: "sub", name: "小標題", sample: "地點／日期", y: 0.12, patch: { fontSize: 6, ...TEXT_STYLES[1].style } },
	{ id: "place", name: "地點標籤", sample: "九份老街", y: -0.36, patch: { fontSize: 5.5, ...TEXT_STYLES[3].style } },
	{ id: "note", name: "旁白註解", sample: "這裡的風很大", y: 0.3, patch: { fontSize: 5, fontFamily: "Iansui", ...TEXT_STYLES[0].style, fontWeight: "normal" } },
];
