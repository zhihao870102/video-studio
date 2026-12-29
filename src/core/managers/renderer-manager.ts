import type { EditorCore } from "@/core";
import type { RootNode } from "@/services/renderer/nodes/root-node";
import type { ExportOptions, ExportResult } from "@/types/export";
import { SceneExporter } from "@/services/renderer/scene-exporter";
import { buildScene } from "@/services/renderer/scene-builder";
import { createTimelineAudioBuffer } from "@/lib/media/audio";
import { getSelectedVideoClip } from "@/lib/export";
import type { TimelineTrack } from "@/types/timeline";

function explainExportError(error: unknown): string {
	const text = error instanceof Error ? error.message : String(error);
	if (/memory|allocation|quota/i.test(text)) return "記憶體不足。請改用 720p 或「檔案小」，或關掉其他分頁再試。";
	if (/encod|codec|config/i.test(text)) return `這個瀏覽器無法輸出這個規格的 MP4。請改用 1080p 或 720p，或換最新版的 Chrome、Edge 再試。（${text}）`;
	if (/decode|codec|sample/i.test(text)) return `有一段素材讀到一半失敗，請移除最近加入的檔案再試。（${text}）`;
	return `匯出中斷：${text}`;
}

export class RendererManager {
	private renderTree: RootNode | null = null;
	private listeners = new Set<() => void>();

	constructor(private editor: EditorCore) {}

	setRenderTree({ renderTree }: { renderTree: RootNode | null }): void {
		this.renderTree = renderTree;
		this.notify();
	}

	getRenderTree(): RootNode | null {
		return this.renderTree;
	}

	async exportProject({
		options,
	}: {
		options: ExportOptions;
	}): Promise<ExportResult> {
		return this.exportTracks({
			tracks: this.editor.timeline.getTracks(),
			duration: this.editor.timeline.getTotalDuration(),
			emptyError: "時間軸上還沒有內容",
			options,
		});
	}

	async exportSelectedClip({
		selection,
		options,
	}: {
		selection: { trackId: string; elementId: string };
		options: ExportOptions;
	}): Promise<ExportResult> {
		const clip = getSelectedVideoClip({
			tracks: this.editor.timeline.getTracks(),
			selection,
		});
		if (!clip) {
			return { success: false, error: "選取的不是影片" };
		}

		return this.exportTracks({
			tracks: clip.tracks,
			duration: clip.duration,
			emptyError: "選取的片段是空的",
			options,
		});
	}

	private async exportTracks({
		tracks,
		duration,
		emptyError,
		options,
	}: {
		tracks: TimelineTrack[];
		duration: number;
		emptyError: string;
		options: ExportOptions;
	}): Promise<ExportResult> {
		const { format, quality, fps, includeAudio, onProgress, onCancel, width, height } =
			options;

		try {
			const mediaAssets = this.editor.media.getAssets();
			const activeProject = this.editor.project.getActive();

			if (!activeProject) {
				return { success: false, error: "沒有開啟中的影片" };
			}

			if (duration === 0) {
				return { success: false, error: emptyError };
			}

			const exportFps = fps || activeProject.settings.fps;
			const canvasSize = activeProject.settings.canvasSize;

			let audioBuffer: AudioBuffer | null = null;
			if (includeAudio) {
				onProgress?.({ progress: 0.05 });
				audioBuffer = await createTimelineAudioBuffer({
					tracks,
					mediaAssets,
					duration,
				});
			}

			const scene = buildScene({
				tracks,
				mediaAssets,
				duration,
				canvasSize,
				fitCanvasSize: canvasSize,
				background: activeProject.settings.background,
			});

			const exporter = new SceneExporter({
				width: canvasSize.width,
				height: canvasSize.height,
				fps: exportFps,
				outWidth: width ?? canvasSize.width,
				outHeight: height ?? canvasSize.height,
				format,
				quality,
				shouldIncludeAudio: !!includeAudio,
				audioBuffer: audioBuffer || undefined,
			});

			exporter.on("progress", (progress) => {
				const adjustedProgress = includeAudio
					? 0.05 + progress * 0.95
					: progress;
				onProgress?.({ progress: adjustedProgress });
			});

			let cancelled = false;
			const checkCancel = () => {
				if (onCancel?.()) {
					cancelled = true;
					exporter.cancel();
				}
			};

			const cancelInterval = setInterval(checkCancel, 100);

			try {
				const buffer = await exporter.export({ rootNode: scene });
				clearInterval(cancelInterval);

				if (cancelled) {
					return { success: false, cancelled: true };
				}

				if (!buffer) {
					return { success: false, error: "匯出沒有產生檔案" };
				}

				return {
					success: true,
					buffer,
				};
			} finally {
				clearInterval(cancelInterval);
			}
		} catch (error) {
			console.error("Export failed:", error);
			return {
				success: false,
				error: explainExportError(error),
			};
		}
	}

	subscribe(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	}

	private notify(): void {
		this.listeners.forEach((fn) => fn());
	}
}
