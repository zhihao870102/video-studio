import type { EditorCore } from "@/core";
import type { MediaAsset } from "@/types/assets";
import { buildImageElement, buildUploadAudioElement, buildVideoElement } from "./element-utils";
import { getMainTrack } from "./track-utils";
import { TIMELINE_CONSTANTS } from "@/constants/timeline-constants";
import { InsertElementCommand } from "@/lib/commands/timeline";

/** 影片和照片接在主軌最後面；聲音放在播放位置。加完後選取它。 */
export function addAssetToTimeline(editor: EditorCore, asset: MediaAsset) {
	const tracks = editor.timeline.getTracks();
	const base = { mediaId: asset.id, name: asset.name, duration: asset.duration ?? TIMELINE_CONSTANTS.DEFAULT_ELEMENT_DURATION };
	let command: InsertElementCommand;
	if (asset.type === "audio") {
		command = new InsertElementCommand({ element: buildUploadAudioElement({ ...base, startTime: editor.playback.getCurrentTime() }), placement: { mode: "auto" } });
	} else {
		const main = getMainTrack({ tracks });
		const startTime = (main?.elements ?? []).reduce((m, e) => Math.max(m, e.startTime + e.duration), 0);
		const element = asset.type === "video" ? buildVideoElement({ ...base, startTime }) : buildImageElement({ ...base, startTime });
		command = new InsertElementCommand({ element, placement: main ? { mode: "explicit", trackId: main.id } : { mode: "auto" } });
	}
	editor.command.execute({ command });
	const trackId = command.getTrackId();
	if (trackId) editor.selection.setSelectedElements({ elements: [{ trackId, elementId: command.getElementId() }] });
}
