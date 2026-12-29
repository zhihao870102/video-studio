import { Button } from "@/components/ui/button";
import { Group } from "@/components/ui/fields";
import { useEditor } from "@/hooks/use-editor";
import { useFileUpload } from "@/hooks/use-file-upload";
import { useImportMedia } from "@/hooks/use-import-media";
import { addAssetToTimeline } from "@/lib/timeline/add-asset";
import type { AudioElement, TimelineTrack } from "@/types/timeline";
import { AssetList } from "./media";

/** 配樂超出影片長度時修到一樣長並加淡出；太短就重複接上 */
export function fitMusic(tracks: TimelineTrack[], elementId: string, newId: () => string): TimelineTrack[] | null {
	const main = tracks.find((t) => t.type === "video" && t.isMain);
	const end = (main?.elements ?? []).reduce((m, e) => Math.max(m, e.startTime + e.duration), 0);
	const track = tracks.find((t) => t.elements.some((e) => e.id === elementId));
	const el = track?.elements.find((e) => e.id === elementId) as AudioElement | undefined;
	if (!track || !el || end <= el.startTime) return null;
	const rate = el.playbackRate ?? 1;
	const sourceEnd = el.trimStart + el.duration * rate + el.trimEnd;
	const full = (sourceEnd - el.trimStart) / rate;
	const parts: AudioElement[] = [];
	let at = el.startTime;
	while (at < end - 0.05 && parts.length < 60) {
		const duration = Math.min(full, end - at);
		parts.push({ ...el, id: parts.length ? newId() : el.id, startTime: at, duration, trimEnd: Math.max(0, sourceEnd - el.trimStart - duration * rate), fadeIn: parts.length ? 0 : el.fadeIn, fadeOut: 0 });
		at += duration;
	}
	const last = parts[parts.length - 1];
	last.fadeOut = Math.min(2, last.duration / 2);
	const others = (track.elements as AudioElement[]).filter((e) => e.id !== elementId && e.startTime + e.duration <= el.startTime + 0.01);
	return tracks.map((t) => (t.id === track.id ? ({ ...t, elements: [...others, ...parts] } as TimelineTrack) : t));
}

export function AudioView() {
	const editor = useEditor();
	const { busy, importFiles } = useImportMedia();
	const { openFilePicker, fileInputProps, dragProps } = useFileUpload({ accept: "audio/*,.m4a,.mp3,.wav", multiple: true, onFilesSelected: (f) => importFiles(f, true) });
	const assets = editor.media.getAssets().filter((a) => a.type === "audio");
	return (
		<div {...dragProps}>
			<input {...fileInputProps} />
			<div className="p-4 pb-2">
				<Button className="w-full" onClick={openFilePicker} disabled={busy !== null}>{busy !== null ? "匯入中" : "匯入音樂或錄音"}</Button>
				<p className="text-muted-foreground mt-2 text-sm">會從播放線的位置放進去。點一下時間軸上的音樂，就能調音量、淡入淡出，或配合影片長度。</p>
			</div>
			{assets.length > 0 && <AssetList assets={assets} onAdd={(a) => addAssetToTimeline(editor, a)} />}
			<Group title="去哪裡找能用的音樂">
				<p className="text-muted-foreground text-sm">下載後再匯入。要公開發布的話，先看清楚該首的授權說明。</p>
				<ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
					<li><a className="text-primary underline underline-offset-4" href="https://www.youtube.com/audiolibrary" target="_blank" rel="noreferrer">YouTube 音效庫</a><span className="dim">，要登入 YouTube</span></li>
					<li><a className="text-primary underline underline-offset-4" href="https://pixabay.com/music/" target="_blank" rel="noreferrer">Pixabay Music</a></li>
					<li><a className="text-primary underline underline-offset-4" href="https://incompetech.com/music/royalty-free/" target="_blank" rel="noreferrer">Incompetech</a><span className="dim">，多半要標示作者</span></li>
				</ul>
				<p className="text-muted-foreground text-sm">發 Reels 時，也可以不配樂，上傳後再用 IG 內建的音樂。</p>
			</Group>
		</div>
	);
}
