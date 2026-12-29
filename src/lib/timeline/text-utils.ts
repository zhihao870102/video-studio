import type { TextElement } from "@/types/timeline";

/** 字幕以底邊對齊，兩行時往上長，不會蓋到畫面下緣 */
export function isBottomAlignedSubtitleText({ element }: { element: TextElement }): boolean {
	return element.isCaption === true;
}
