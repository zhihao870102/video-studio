import { useState } from "react";
import { toast } from "sonner";
import { useEditor } from "@/hooks/use-editor";
import { processMediaAssets } from "@/lib/media/processing";
import { AddMediaAssetCommand } from "@/lib/commands/media";
import { addAssetToTimeline } from "@/lib/timeline/add-asset";

/** 匯入檔案；place 為真時依檔名順序直接排上時間軸 */
export function useImportMedia() {
	const editor = useEditor();
	const [busy, setBusy] = useState<number | null>(null);
	const importFiles = async (list: FileList | File[], place: boolean) => {
		const files = Array.from(list).sort((a, b) => a.name.localeCompare(b.name, "zh-Hant-TW", { numeric: true }));
		if (!files.length) return;
		const projectId = editor.project.getActive().metadata.id;
		setBusy(0);
		try {
			const assets = await processMediaAssets({ files, onProgress: ({ progress }) => setBusy(progress) });
			for (const asset of assets) {
				const command = new AddMediaAssetCommand(projectId, asset);
				command.execute();
				const added = editor.media.getAssets().find((a) => a.id === command.getAssetId());
				if (added && place) addAssetToTimeline(editor, added);
			}
		} catch (error) {
			console.error(error);
			toast.error("檔案讀不進來，請確認影片能正常播放");
		} finally {
			setBusy(null);
		}
	};
	return { busy, importFiles };
}
