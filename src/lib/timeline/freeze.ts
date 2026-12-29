import type { ImageElement, TimelineTrack, VideoElement } from "@/types/timeline";
import { generateUUID } from "@/utils/id";

/** 在主軌片段的 time 這一刻切開，把定格圖插在中間，後面的片段順延。 */
export function insertFreeze({ tracks, trackId, elementId, time, still }: { tracks: TimelineTrack[]; trackId: string; elementId: string; time: number; still: ImageElement }): TimelineTrack[] {
	return tracks.map((track) => {
		if (track.id !== trackId || track.type !== "video") return track;
		const elements = track.elements.flatMap((el) => {
			if (el.id !== elementId) return [el.startTime > time ? { ...el, startTime: el.startTime + still.duration } : el];
			const clip = el as VideoElement;
			const left = time - clip.startTime;
			const right = clip.duration - left;
			if (left < 0.02) return [still, { ...clip, startTime: time + still.duration }];
			const rate = clip.playbackRate ?? 1;
			// 倒放時，前半段播的是素材的後段
			const cutLeft = clip.reversed ? { trimStart: clip.trimStart + right * rate } : { trimEnd: clip.trimEnd + right * rate };
			const cutRight = clip.reversed ? { trimEnd: clip.trimEnd + left * rate } : { trimStart: clip.trimStart + left * rate };
			return [
				{ ...clip, ...cutLeft, duration: left, ...("fadeOut" in clip ? { fadeOut: 0 } : {}) },
				still,
				{ ...clip, ...cutRight, id: generateUUID(), startTime: time + still.duration, duration: right, ...("fadeIn" in clip ? { fadeIn: 0 } : {}) },
			];
		});
		return { ...track, elements } as TimelineTrack;
	});
}
