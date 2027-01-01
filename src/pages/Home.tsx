import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Guide } from "@/components/help/guide";
import { RATIOS } from "@/constants/project-constants";
import { useEditor } from "@/hooks/use-editor";
import { AddMediaAssetCommand } from "@/lib/commands/media";
import { processMediaAssets } from "@/lib/media/processing";
import { useRouter } from "@/lib/navigation";
import { formatTimeCode } from "@/lib/time";
import { addAssetToTimeline } from "@/lib/timeline/add-asset";
import { useAssetsPanelStore } from "@/stores/assets-panel-store";
import type { TProjectMetadata } from "@/types/project";

const FEEDBACK = "https://docs.google.com/forms/d/e/1FAIpQLSecltUGITFXW_ZcheBbu_VU2YDHO6s6JpTbBX0aJLRbt6pNXg/viewform?usp=pp_url&entry.1421999130=%E5%BD%B1%E7%89%87%E5%89%AA%E8%BC%AF";
const SAMPLES = ["01_海邊.mp4", "02_山路.mp4", "03_夜車.mp4", "配樂.m4a"];
const FILES = ["samples/sea.mp4", "samples/mountain.mp4", "samples/night.mp4", "samples/music.m4a"];

export function HomePage() {
	const editor = useEditor();
	const router = useRouter();
	const [busy, setBusy] = useState<string | null>(null);
	const [guide, setGuide] = useState(false);
	const [space, setSpace] = useState<{ used: number; quota: number } | null>(null);
	const projects = [...editor.project.getSavedProjects()].sort((a, b) => +b.updatedAt - +a.updatedAt);
	useEffect(() => {
		editor.project.closeProject();
		void editor.project.loadAllProjects();
		void navigator.storage?.estimate?.().then((e) => setSpace({ used: e.usage ?? 0, quota: e.quota ?? 0 }));
	}, [editor]);

	const today = () => { const d = new Date(); return `${d.getMonth() + 1}月${d.getDate()}日的影片`; };
	const create = async (size: { width: number; height: number }) => {
		setBusy("new");
		// 請瀏覽器不要在空間不足時自動清掉剪輯進度
		void navigator.storage?.persist?.();
		try { router.push(`/edit/${await editor.project.createNewProject({ name: today(), canvasSize: { width: size.width, height: size.height } })}`); } catch { setBusy(null); }
	};
	const practice = async () => {
		setBusy("sample");
		try {
			const files = await Promise.all(FILES.map(async (path, i) => { const r = await fetch(path); if (!r.ok) throw new Error(path); return new File([await r.blob()], SAMPLES[i], { type: path.endsWith("mp4") ? "video/mp4" : "audio/mp4" }); }));
			const id = await editor.project.createNewProject({ name: "範例練習", canvasSize: { width: 1080, height: 1920 } });
			for (const asset of await processMediaAssets({ files })) {
				const command = new AddMediaAssetCommand(id, asset);
				command.execute();
				await command.saved();
				const added = editor.media.getAssets().find((a) => a.id === command.getAssetId());
				if (added && added.type === "video") addAssetToTimeline(editor, added);
			}
			editor.selection.clearSelection();
			await editor.save.flush();
			router.push(`/edit/${id}`);
			setTimeout(() => useAssetsPanelStore.getState().setHelp("tour"), 700);
		} catch (e) { console.error(e); toast.error("範例載入失敗，請確認網路連線再試一次"); setBusy(null); }
	};

	return (
		<div className="min-h-full">
			<header className="bg-head flex h-[61px] items-center border-b px-4 md:px-6"><h1 className="t-site m-0 flex items-center gap-[9px]"><img src="icon.svg?v=2" alt="" width={26} height={26} className="size-[26px] shrink-0" />影片剪輯</h1><span className="flex-1" /><Button variant="ghost" size="sm" onClick={() => window.open(FEEDBACK, "_blank", "noopener")}>意見</Button><Button variant="ghost" size="sm" onClick={() => setGuide(true)}>教學</Button></header>
			<main className="px-4 py-10 md:px-6">
				<section>
					<h2 className="t-page m-0">剪一支新影片</h2>
					<p className="dim mt-2 text-base">選好比例就開始，之後隨時能改。影片留在你的裝置，不會上傳。</p>
					<div className="mt-6 grid grid-cols-2 border-t border-l md:grid-cols-4">
						{RATIOS.map((r) => (
							<button key={r.id} type="button" disabled={!!busy} onClick={() => create(r)} className="hover:bg-secondary flex flex-col gap-4 border-r border-b p-4 text-left disabled:opacity-50">
								<span className="grid h-24 place-items-center"><i className="border-primary block border-2" style={{ width: (88 * r.width) / Math.max(r.width, r.height), height: (88 * r.height) / Math.max(r.width, r.height) }} /></span>
								<span><b className="block text-base">{r.label}</b><span className="dim text-sm">{r.note}</span></span>
							</button>
						))}
					</div>
					<p className="mt-4 flex flex-wrap items-center gap-x-2">第一次用？<Button variant="link" className="text-base pointer-coarse:!h-11" disabled={!!busy} onClick={practice}>{busy === "sample" ? "準備範例中" : "拿範例影片跟著做一遍"}</Button></p>
				</section>
				<section className="mt-16">
					<h2 className="t-item m-0 mb-4">剪過的影片</h2>
					{!editor.project.getIsInitialized() ? <p className="dim" role="status">讀取中</p> : projects.length === 0 ? (
						<p className="dim border-t py-4">還沒有影片。剪到一半離開也會自動存在這裡。</p>
					) : <ul className="m-0 list-none border-t p-0">{projects.map((p) => <Row key={p.id} p={p} />)}</ul>}
					{projects.length > 0 && space && <p className="dim num mt-4 text-sm">影片與素材共用掉 {space.used < 1e9 ? `${Math.max(1, Math.round(space.used / 1e6))} MB` : `${(space.used / 1e9).toFixed(1)} GB`}，還有約 {Math.max(0, (space.quota - space.used) / 1e9).toFixed(0)} GB 可用。只存在這個瀏覽器，清除瀏覽資料會一起刪除。</p>}
				</section>
				<footer className="dim mt-16 border-t pt-4 text-sm">改作自開源專案 <a className="text-primary underline underline-offset-4" href="https://github.com/msgbyte/cutia" target="_blank" rel="noreferrer">Cutia</a>（MIT）。<a className="text-primary underline underline-offset-4" href="licenses/">授權與來源</a></footer>
			</main>
			<Guide open={guide} onClose={() => setGuide(false)} showTour={false} />
		</div>
	);
}

function Row({ p }: { p: TProjectMetadata }) {
	const editor = useEditor();
	const router = useRouter();
	const open = () => router.push(`/edit/${p.id}`);
	const remove = () => { if (confirm(`要刪除「${p.name}」嗎？剪輯進度和匯入的素材都會移除，無法復原。你電腦裡的原始檔不受影響。`)) void editor.project.deleteProjects({ ids: [p.id] }); };
	return (
		<li className="flex flex-wrap items-center gap-x-4 border-b md:flex-nowrap">
			<button type="button" onClick={open} className="hover:bg-secondary flex min-w-0 flex-1 items-center gap-4 py-2 pr-2 text-left">
				<span className="bg-field block h-16 w-24 shrink-0">{p.thumbnail && <img src={p.thumbnail} alt="" className="block h-16 w-24 object-contain" />}</span>
				<span className="min-w-0"><b className="block truncate">{p.name}</b><span className="dim num text-sm">{formatTimeCode({ timeInSeconds: p.duration, format: "MM:SS" })}，{p.updatedAt.toLocaleDateString("zh-TW")} 改過</span></span>
			</button>
			<span className="flex max-md:w-full max-md:justify-end"><Button variant="ghost" size="sm" onClick={() => void editor.project.duplicateProjects({ ids: [p.id] })}>複製</Button><Button variant="ghost" size="sm" className="text-destructive" onClick={remove}>刪除</Button></span>
		</li>
	);
}
