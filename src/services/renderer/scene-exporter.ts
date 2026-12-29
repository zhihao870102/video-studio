import EventEmitter from "eventemitter3";

import { AudioBufferSource, BufferTarget, canEncodeAudio, CanvasSource, Mp4OutputFormat, Output, WebMOutputFormat } from "mediabunny";
import type { RootNode } from "./nodes/root-node";
import { CanvasRenderer } from "./canvas-renderer";

export type ExportFormat = "mp4" | "webm";
export type ExportQuality = "low" | "medium" | "high" | "very_high";

type ExportParams = {
	width: number;
	height: number;
	fps: number;
	outWidth: number;
	outHeight: number;
	format: ExportFormat;
	quality: ExportQuality;
	shouldIncludeAudio?: boolean;
	audioBuffer?: AudioBuffer;
};

/** 1080p 30fps 的位元率（Mbps），其他尺寸依像素數換算 */
const MBPS: Record<ExportQuality, number> = { low: 3, medium: 5, high: 10, very_high: 18 };

export type SceneExporterEvents = {
	progress: [progress: number];
	complete: [buffer: ArrayBuffer];
	error: [error: Error];
	cancelled: [];
};

export class SceneExporter extends EventEmitter<SceneExporterEvents> {
	private renderer: CanvasRenderer;
	private format: ExportFormat;
	private quality: ExportQuality;
	private shouldIncludeAudio: boolean;
	private audioBuffer?: AudioBuffer;

	private isCancelled = false;

	constructor({
		width,
		height,
		fps,
		outWidth,
		outHeight,
		format,
		quality,
		shouldIncludeAudio,
		audioBuffer,
	}: ExportParams) {
		super();
		this.renderer = new CanvasRenderer({
			width,
			height,
			fps,
			ratio: outWidth / width,
			quality: "high",
		});

		this.format = format;
		this.quality = quality;
		this.shouldIncludeAudio = shouldIncludeAudio ?? false;
		this.audioBuffer = audioBuffer;
	}

	cancel(): void {
		this.isCancelled = true;
	}

	async export({
		rootNode,
	}: {
		rootNode: RootNode;
	}): Promise<ArrayBuffer | null> {
		const { fps } = this.renderer;
		const frameCount = Math.max(1, Math.round(rootNode.duration * fps));

		const outputFormat =
			this.format === "webm" ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: "in-memory" });

		const output = new Output({
			format: outputFormat,
			target: new BufferTarget(),
		});

		const videoSource = new CanvasSource(this.renderer.canvas, {
			codec: this.format === "webm" ? "vp9" : "avc",
			bitrate: Math.round(MBPS[this.quality] * 1e6 * ((this.renderer.canvas.width * this.renderer.canvas.height) / (1920 * 1080)) ** 0.85 * (fps / 30) ** 0.6),
			keyFrameInterval: 2,
		});

		output.addVideoTrack(videoSource, { frameRate: fps });

		let audioSource: AudioBufferSource | null = null;
		if (this.shouldIncludeAudio && this.audioBuffer) {
			if (this.format === "mp4" && !(await canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: 44100, bitrate: 192000 }))) {
				// Firefox 和部分 Linux 瀏覽器沒有 AAC 編碼器，改用內附的
				const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
				registerAacEncoder();
			}
			audioSource = new AudioBufferSource({
				codec: this.format === "webm" ? "opus" : "aac",
				bitrate: 192000,
			});
			output.addAudioTrack(audioSource);
		}

		await output.start();

		if (audioSource && this.audioBuffer) {
			await audioSource.add(this.audioBuffer);
			audioSource.close();
		}

		for (let i = 0; i < frameCount; i++) {
			// 讓出主執行緒，進度和取消按鈕才會有反應
			if (i % 8 === 0) await new Promise((r) => setTimeout(r, 0));
			if (this.isCancelled) {
				await output.cancel();
				this.emit("cancelled");
				return null;
			}

			const time = i / fps;
			// 取每格中間的時間，避免片段交界處差一格
			await this.renderer.render({ node: rootNode, time: Math.min(time + 0.25 / fps, rootNode.duration - 1e-3) });
			await videoSource.add(time, 1 / fps);

			this.emit("progress", i / frameCount);
		}

		if (this.isCancelled) {
			await output.cancel();
			this.emit("cancelled");
			return null;
		}

		videoSource.close();
		await output.finalize();
		this.emit("progress", 1);

		const buffer = output.target.buffer;
		if (!buffer) {
			this.emit("error", new Error("影片匯出失敗"));
			return null;
		}

		this.emit("complete", buffer);
		return buffer;
	}
}
