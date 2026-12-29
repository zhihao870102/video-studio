import type { CanvasRenderer } from "../canvas-renderer";
import { VisualNode, type VisualNodeParams } from "./visual-node";
import { videoCache } from "@/services/video-cache/service";

export interface VideoNodeParams extends VisualNodeParams {
	url: string;
	file: File;
	mediaId: string;
	sourceDuration?: number;
	/** 同一支影片切成多段時，相鄰兩段各用一個解碼器，轉場才不會互搶 */
	decoderKey?: string;
}

export class VideoNode extends VisualNode<VideoNodeParams> {
	async render({ renderer, time }: { renderer: CanvasRenderer; time: number }) {
		await super.render({ renderer, time });

		if (!this.isInRange(time)) {
			return;
		}

		const last = Math.max(0, (this.params.sourceDuration ?? Number.POSITIVE_INFINITY) - 0.05);
		const videoTime = Math.min(last, Math.max(0, this.getLocalTime(time)));
		const frame = await videoCache.getFrameAt({
			mediaId: this.params.mediaId,
			decoderKey: this.params.decoderKey,
			file: this.params.file,
			time: videoTime,
		});

		if (frame) {
			this.renderVisual({
				renderer,
				source: frame.canvas,
				sourceWidth: frame.canvas.width,
				sourceHeight: frame.canvas.height,
			});
		}
	}
}
