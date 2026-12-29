import { ALL_FORMATS, AudioBufferSink, BlobSource, Input } from "mediabunny";

const cache = new WeakMap<File, Promise<AudioBuffer | null>>();

/**
 * 取出檔案裡的聲音，沒有聲音時回傳 null。
 * 只讀聲音那一軌，不會把整支影片載入記憶體，幾 GB 的手機影片也能處理。預覽、匯出、辨識共用同一份結果。
 */
export function decodeFileAudio(file: File): Promise<AudioBuffer | null> {
	let job = cache.get(file);
	if (!job) {
		job = decode(file).catch((error) => {
			cache.delete(file);
			console.warn("聲音解碼失敗", file.name, error);
			return null;
		});
		cache.set(file, job);
	}
	return job;
}

async function decode(file: File): Promise<AudioBuffer | null> {
	const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
	let track: Awaited<ReturnType<typeof input.getPrimaryAudioTrack>> = null;
	try {
		track = await input.getPrimaryAudioTrack();
		if (!track) return null;
		if (!(await track.canDecode())) throw new Error("codec");
	} catch (error) {
		// 少見的格式交給瀏覽器內建的解碼器，但只限不大的檔案
		if (file.size > 200e6) throw error;
		const ctx = new OfflineAudioContext(2, 1, 48000);
		return ctx.decodeAudioData(await file.arrayBuffer());
	}
	const rate = track.sampleRate;
	const channels = Math.min(2, track.numberOfChannels);
	const total = Math.ceil((await track.computeDuration()) * rate) + 1;
	const out = new AudioBuffer({ numberOfChannels: channels, length: Math.max(1, total), sampleRate: rate });
	const target = Array.from({ length: channels }, (_, c) => out.getChannelData(c));
	for await (const { buffer, timestamp } of new AudioBufferSink(track).buffers()) {
		const at = Math.round(timestamp * rate);
		const from = Math.max(0, -at);
		const count = Math.min(buffer.length, total - at) - from;
		if (count <= 0) continue;
		for (let c = 0; c < channels; c++) target[c].set(buffer.getChannelData(c).subarray(from, from + count), at + from);
	}
	return out;
}
