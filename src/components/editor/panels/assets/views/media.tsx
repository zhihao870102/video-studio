import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, MusicNote03Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useEditor } from "@/hooks/use-editor";
import { useFileUpload } from "@/hooks/use-file-upload";
import { useImportMedia } from "@/hooks/use-import-media";
import { addAssetToTimeline } from "@/lib/timeline/add-asset";
import { clearDragData, setDragData } from "@/lib/drag-data";
import { formatTimeCode } from "@/lib/time";
import type { MediaAsset } from "@/types/assets";

export function MediaView() {
	const editor = useEditor();
	const { busy, importFiles } = useImportMedia();
	const { isDragOver, openFilePicker, fileInputProps, dragProps } = useFileUpload({ accept: "video/*,image/*,audio/*,.mov,.mkv,.m4a", multiple: true, onFilesSelected: (f) => importFiles(f, true) });
	const assets = editor.media.getAssets().filter((a) => !a.ephemeral).sort((a, b) => a.name.localeCompare(b.name, "zh-Hant-TW", { numeric: true }));
	return (
		<div className="flex min-h-full flex-col" {...dragProps}>
			<input {...fileInputProps} />
			<div className="p-4 pb-2" data-tour="import">
				<Button className="w-full" onClick={openFilePicker} disabled={busy !== null}>{busy !== null ? `匯入中 ${Math.round(busy)}%` : "匯入影片或照片"}</Button>
				{busy !== null && <Progress value={busy} className="mt-2" />}
				<p className="text-muted-foreground mt-2 text-sm">可以一次選很多個，會依檔名順序排上時間軸。檔案只留在你的裝置，不會上傳。</p>
			</div>
			{assets.length === 0 ? (
				<button type="button" onClick={openFilePicker} className={`mx-4 my-2 flex min-h-32 flex-1 flex-col items-center justify-center gap-1 border border-dashed p-4 text-center max-md:hidden ${isDragOver ? "border-primary bg-accent" : "border-input"}`}>
					<b>還沒有素材</b><span className="text-muted-foreground text-sm">把檔案拖進來也可以</span>
				</button>
			) : (
				<AssetList assets={assets} onAdd={(a) => addAssetToTimeline(editor, a)} />
			)}
			{isDragOver && assets.length > 0 && <p className="border-primary mx-4 mb-4 border border-dashed p-4 text-center text-sm">放開就會匯入</p>}
		</div>
	);
}

export function AssetList({ assets, onAdd }: { assets: MediaAsset[]; onAdd: (a: MediaAsset) => void }) {
	const editor = useEditor();
	const used = new Set(editor.timeline.getTracks().flatMap((t) => t.elements.map((e) => ("mediaId" in e ? e.mediaId : ""))));
	const remove = (a: MediaAsset) => {
		if (used.has(a.id) && !confirm(`「${a.name}」正在影片裡使用，移除後時間軸上的片段也會消失，而且無法復原。要移除嗎？`)) return;
		void editor.media.removeMediaAsset({ projectId: editor.project.getActive().metadata.id, id: a.id }).then(() => editor.command.clear());
	};
	return (
		<ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2 px-4 pt-2 pb-4">
			{assets.map((a) => (
				<li key={a.id} className="group relative min-w-0" draggable onDragStart={(e) => { setDragData({ dataTransfer: e.dataTransfer, dragData: { id: a.id, type: "media", mediaType: a.type, name: a.name } }); e.dataTransfer.effectAllowed = "copy"; }} onDragEnd={() => clearDragData()}>
					<button type="button" onClick={() => onAdd(a)} title="加到影片裡" className="bg-field relative block aspect-video w-full overflow-hidden border hover:border-primary">
						{a.thumbnailUrl || a.type === "image" ? <img src={a.thumbnailUrl ?? a.url} alt="" draggable={false} className="size-full object-cover" /> : <HugeiconsIcon icon={MusicNote03Icon} className="text-muted-foreground m-auto size-6" />}
						<span className="bg-primary text-primary-foreground absolute right-0 bottom-0 grid size-7 place-items-center"><HugeiconsIcon icon={PlusSignIcon} className="size-4" /></span>
						{a.duration ? <span className="num absolute bottom-0 left-0 bg-black/70 px-1 text-xs text-white">{formatTimeCode({ timeInSeconds: a.duration, format: "MM:SS" })}</span> : null}
						{used.has(a.id) && <span className="absolute top-0 left-0 bg-black/70 px-1 text-xs text-white">已使用</span>}
					</button>
					<div className="flex items-center">
						<span className="text-muted-foreground min-w-0 flex-1 truncate text-xs" title={a.name}>{a.name}</span>
						<button type="button" aria-label={`移除 ${a.name}`} title="移除素材" onClick={() => remove(a)} className="text-muted-foreground hover:text-foreground grid size-7 shrink-0 place-items-center"><HugeiconsIcon icon={Delete02Icon} className="size-4" /></button>
					</div>
				</li>
			))}
		</ul>
	);
}
