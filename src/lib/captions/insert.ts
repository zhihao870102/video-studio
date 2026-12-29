import type { EditorCore } from "@/core";
import type { CaptionChunk } from "@/types/transcription";
import type { TextElement, TextTrack, TimelineTrack } from "@/types/timeline";
import { TEXT_STYLES } from "@/constants/text-constants";
import { generateUUID } from "@/utils/id";

export type CaptionLook = Pick<TextElement, "fontSize" | "fontFamily"> & { styleId: string; bottom: number };
export const DEFAULT_CAPTION_LOOK: CaptionLook = { fontSize: 5, fontFamily: "Noto Sans TC", styleId: "stroke", bottom: 16 };

export const isCaptionTrack = (t: TimelineTrack): t is TextTrack => t.type === "text" && t.elements.some((e) => e.isCaption);

export function captionPatch(look: CaptionLook, height: number, current?: TextElement): Partial<TextElement> {
	const style = TEXT_STYLES.find((s) => s.id === look.styleId) ?? TEXT_STYLES[0];
	return {
		...style.style, fontSize: look.fontSize, fontFamily: look.fontFamily,
		transform: { scale: current?.transform.scale ?? 1, rotate: current?.transform.rotate ?? 0, position: { x: current?.transform.position.x ?? 0, y: height / 2 - (height * look.bottom) / 100 } },
	};
}

/** 把字幕放到獨立的字幕軌；replace 時換掉原本的字幕 */
export function insertCaptions(editor: EditorCore, chunks: CaptionChunk[], look: CaptionLook, replace: boolean) {
	const { height } = editor.project.getActive().settings.canvasSize;
	const track: TextTrack = {
		id: generateUUID(), name: "字幕", type: "text", hidden: false,
		elements: chunks.map((c): TextElement => ({
			id: generateUUID(), type: "text", name: "字幕", isCaption: true, content: c.text, startTime: c.startTime, duration: c.duration, trimStart: 0, trimEnd: 0,
			textAlign: "center", fontStyle: "normal", textDecoration: "none", opacity: 1, color: "#fff", backgroundColor: "transparent", fontWeight: "bold",
			...(captionPatch(look, height) as Required<Pick<TextElement, "transform" | "fontSize" | "fontFamily">>),
		})),
	};
	const rest = editor.timeline.getTracks().filter((t) => !(replace && isCaptionTrack(t)));
	editor.timeline.commitTracks([track, ...rest]);
}
