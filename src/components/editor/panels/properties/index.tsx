import { useEditor } from "@/hooks/use-editor";
import type { AudioElement, ImageElement, TextElement, VideoElement } from "@/types/timeline";
import { AudioProperties } from "./audio-properties";
import { ClipProperties } from "./clip-properties";
import { TextProperties } from "./text-properties";

export function PropertiesPanel() {
	const editor = useEditor();
	const items = editor.timeline.getElementsWithTracks({ elements: editor.selection.getSelectedElements() });
	const refs = <T,>(types: string[]) => items.filter((i) => types.includes(i.element.type)).map((i) => ({ trackId: i.track.id, elementId: i.element.id, el: i.element as T }));
	const text = refs<TextElement>(["text"]);
	const clips = refs<VideoElement | ImageElement>(["video", "image"]);
	const audio = refs<AudioElement>(["audio"]);
	if (items.length === 0) {
		return (
			<div className="text-muted-foreground p-4 text-sm">
				<b className="text-foreground block">還沒選取片段</b>
				點時間軸上的影片、文字或音樂，這裡會出現它的設定。
			</div>
		);
	}
	return (
		<div>
			{items.length > 1 && <p className="text-muted-foreground border-b px-4 py-2 text-sm">已選 {items.length} 個，改了會一起套用。</p>}
			{text.length > 0 && <TextProperties items={text} key={`t${text[0].elementId}`} />}
			{clips.length > 0 && <ClipProperties items={clips} key={`c${clips[0].elementId}`} />}
			{audio.length > 0 && <AudioProperties items={audio} key={`a${audio[0].elementId}`} />}
		</div>
	);
}
