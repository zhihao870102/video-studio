import type { ImageElement, TimelineElement, TimelineTrack, VideoElement, VideoTrack } from "@/types/timeline";
import type { MediaAsset } from "@/types/assets";
import { cleanupTransitionsForTrack } from "./transition-utils";

type Clip = VideoElement | ImageElement;

const EPS = 1e-4;
const rateOf = (c: Clip) => (c.type === "video" ? (c.playbackRate ?? 1) : 1);
const endOf = (c: TimelineElement) => c.startTime + c.duration;
const mainOf = (tracks: TimelineTrack[]) =>
	tracks.find((t): t is VideoTrack => t.type === "video" && t.isMain);

const sameLayout = (a: Clip[], b: Clip[]) =>
	a.length === b.length &&
	a.every((x, i) => {
		const y = b[i];
		return x.id === y.id && Math.abs(x.startTime - y.startTime) < EPS && Math.abs(x.duration - y.duration) < EPS &&
			Math.abs(x.trimStart - y.trimStart) < EPS && rateOf(x) === rateOf(y);
	});

/** 決定主軌順序：沒動過的片段照原本時間排，剛移動或插入的片段放到最靠近的接縫。 */
function orderClips(before: Clip[], after: Clip[]): Clip[] {
	const old = new Map(before.map((c) => [c.id, c]));
	const moved: Clip[] = [];
	const still: Clip[] = [];
	for (const c of after) {
		const o = old.get(c.id);
		const isMoved = !o || (Math.abs(o.startTime - c.startTime) > EPS && Math.abs(o.duration - c.duration) < EPS && Math.abs(o.trimStart - c.trimStart) < EPS);
		(isMoved ? moved : still).push(c);
	}
	const byStart = (a: Clip, b: Clip) => a.startTime - b.startTime;
	still.sort(byStart);
	moved.sort(byStart);
	const out = [...still];
	for (const m of moved) {
		const at = out.findIndex((c) => c.startTime + c.duration / 2 > m.startTime);
		out.splice(at < 0 ? out.length : at, 0, m);
	}
	return out;
}

/** 找出 before 時間軸上 time 這一刻的畫面，在 after 主軌上落在哪一秒；畫面被剪掉時回傳 null。 */
function makeTimeMap(before: Clip[], after: Clip[]) {
	return (time: number): { time: number; cut: boolean } => {
		const src = before.find((c) => time >= c.startTime - EPS && time < endOf(c) - EPS);
		if (!src) {
			const oldEnd = before.reduce((m, c) => Math.max(m, endOf(c)), 0);
			const newEnd = after.reduce((m, c) => Math.max(m, endOf(c)), 0);
			return { time: Math.max(0, time + (time >= oldEnd - EPS ? newEnd - oldEnd : 0)), cut: false };
		}
		const reversed = src.type === "video" && src.reversed;
		const local = time - src.startTime;
		const sourceTime = src.trimStart + (reversed ? src.duration - local : local) * rateOf(src);
		const hits = after.filter((c) => c.mediaId === src.mediaId && sourceTime >= c.trimStart - EPS && sourceTime < c.trimStart + c.duration * rateOf(c) + (reversed ? EPS : -EPS));
		const hit = hits.find((c) => c.id === src.id) ?? hits.sort((a, b) => Math.abs(a.startTime - src.startTime) - Math.abs(b.startTime - src.startTime))[0];
		if (hit) {
			const off = (sourceTime - hit.trimStart) / rateOf(hit);
			return { time: hit.startTime + (hit.type === "video" && hit.reversed ? hit.duration - off : off), cut: false };
		}
		const same = after.find((c) => c.id === src.id);
		if (same) return { time: sourceTime < same.trimStart ? same.startTime : endOf(same), cut: true };
		const next = before.filter((c) => c.startTime > src.startTime).map((c) => after.find((a) => a.id === c.id)).find(Boolean);
		return { time: next ? next.startTime : after.reduce((m, c) => Math.max(m, endOf(c)), 0), cut: true };
	};
}

/**
 * 主軌自動貼齊：主軌片段永遠頭尾相接，不留黑畫面。
 * 主軌有變動時，字幕、文字、子畫面與「從影片分離的聲音」跟著它原本對到的畫面移動；配樂不動。
 */
export function applyMagnet({ before, after, mediaAssets }: { before: TimelineTrack[]; after: TimelineTrack[]; mediaAssets: MediaAsset[] }): TimelineTrack[] {
	const mainBefore = mainOf(before);
	const mainAfter = mainOf(after);
	if (!mainAfter) return after;
	const oldClips = [...(mainBefore?.elements ?? [])].sort((a, b) => a.startTime - b.startTime);
	const rawClips = [...mainAfter.elements].sort((a, b) => a.startTime - b.startTime);
	if (sameLayout(oldClips, rawClips)) return after;

	let cursor = 0;
	const packed = orderClips(oldClips, mainAfter.elements).map((c) => {
		const next = Math.abs(c.startTime - cursor) < EPS ? c : { ...c, startTime: cursor };
		cursor += c.duration;
		return next;
	});

	const map = makeTimeMap(oldClips, packed);
	const videoIds = new Set(mediaAssets.filter((m) => m.type === "video").map((m) => m.id));
	const known = new Map(before.flatMap((t) => t.elements.map((e) => [e.id, e] as const)));

	return after.flatMap((track): TimelineTrack[] => {
		if (track.id === mainAfter.id)
			return [cleanupTransitionsForTrack({ track: { ...mainAfter, elements: packed } })];
		let changed = false;
		const elements = (track.elements as TimelineElement[]).flatMap((el): TimelineElement[] => {
			const linked = el.type !== "audio" || (el.sourceType === "upload" && videoIds.has(el.mediaId));
			const prev = known.get(el.id);
			// 同一個指令裡自己也被移動過的元件，以使用者的動作為準
			if (!linked || !prev || Math.abs(prev.startTime - el.startTime) > EPS) return [el];
			const head = map(el.startTime);
			if (head.cut) {
				const tail = map(endOf(el) - 0.01);
				if (tail.cut && el.type === "text" && el.isCaption) { changed = true; return []; }
			}
			if (Math.abs(head.time - el.startTime) < EPS) return [el];
			changed = true;
			return [{ ...el, startTime: head.time }];
		});
		if (!changed) return [track];
		if (elements.length === 0) return [];
		if (track.type === "text") {
			elements.sort((a, b) => a.startTime - b.startTime);
			for (let i = 0; i < elements.length - 1; i++) {
				const room = elements[i + 1].startTime - elements[i].startTime;
				if (room > 0.05 && elements[i].duration > room) elements[i] = { ...elements[i], duration: room };
			}
		}
		return [{ ...track, elements } as TimelineTrack];
	});
}
