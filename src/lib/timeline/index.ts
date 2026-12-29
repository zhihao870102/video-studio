import type { TimelineTrack } from "@/types/timeline";

export * from "./track-utils";
export * from "./element-utils";
export * from "./zoom-utils";
export * from "./ruler-utils";
export * from "./transition-utils";

export function calculateTotalDuration({
	tracks,
}: {
	tracks: TimelineTrack[];
}): number {
	if (tracks.length === 0) return 0;

	// 影片長度以畫面為準：配樂比畫面長時，多出來的部分不播放也不匯出，才不會留一段黑畫面
	const visual = tracks.filter((track) => track.type !== "audio" && track.elements.length > 0);
	const trackEndTimes = (visual.length > 0 ? visual : tracks).map((track) =>
		track.elements.reduce((maxEnd, element) => {
			const elementEnd = element.startTime + element.duration;
			return Math.max(maxEnd, elementEnd);
		}, 0),
	);

	return Math.max(...trackEndTimes, 0);
}

/** 時間軸要畫多長：包含超出畫面的配樂 */
export function getContentEnd({ tracks }: { tracks: TimelineTrack[] }): number {
	return Math.max(0, ...tracks.flatMap((track) => track.elements.map((element) => element.startTime + element.duration)));
}
