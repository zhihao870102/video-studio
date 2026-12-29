import type { MediaAsset } from "@/types/assets";
import type { TimelineTrack } from "@/types/timeline";
import { createTimelineAudioBuffer } from "./audio";

/**
 * 取出要辨識的聲音（16 kHz 單聲道）。
 * 有影片原音時只聽原音，配樂不送進去，歌詞才不會被當成說話。
 */
export async function extractSpeech({ tracks, mediaAssets, duration }: { tracks: TimelineTrack[]; mediaAssets: MediaAsset[]; duration: number }): Promise<Float32Array | null> {
	if (duration <= 0) return null;
	const full = (list: TimelineTrack[]) => list.map((t) => ({ ...t, elements: t.elements.map((e) => ({ ...e, ...("volume" in e && e.volume === 0 ? {} : { volume: 1 }), fadeIn: 0, fadeOut: 0 })) }) as TimelineTrack);
	const videoIds = new Set(mediaAssets.filter((a) => a.type === "video").map((a) => a.id));
	const voice = full(tracks.flatMap((t): TimelineTrack[] => (t.type === "video" ? [t] : t.type === "audio" ? [{ ...t, elements: t.elements.filter((e) => e.sourceType === "upload" && videoIds.has(e.mediaId)) }] : [])));
	const mix = async (list: TimelineTrack[]) => {
		const buf = await createTimelineAudioBuffer({ tracks: list, mediaAssets, duration });
		if (!buf) return null;
		const ctx = new OfflineAudioContext(1, Math.ceil(duration * 16000), 16000);
		const src = ctx.createBufferSource();
		src.buffer = buf;
		src.connect(ctx.destination);
		src.start();
		const data = (await ctx.startRendering()).getChannelData(0);
		let peak = 0;
		for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
		if (peak < 0.003) return null;
		const out = new Float32Array(data.length);
		const k = Math.min(20, 0.9 / peak);
		for (let i = 0; i < data.length; i++) out[i] = data[i] * k;
		return out;
	};
	return (await mix(voice)) ?? (await mix(full(tracks)));
}
