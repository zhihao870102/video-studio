import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Opts } from "@/components/ui/fields";
import { Progress } from "@/components/ui/progress";
import { useEditor } from "@/hooks/use-editor";
import { saveBlob } from "@/lib/download";
import { formatTimeCode } from "@/lib/time";
import { useAssetsPanelStore } from "@/stores/assets-panel-store";
import type { ExportQuality } from "@/types/export";

const RES = [{ value: 1080, label: "1080p" }, { value: 720, label: "720p" }, { value: 2160, label: "4K" }];
const QUALITY: { value: ExportQuality; label: string }[] = [{ value: "medium", label: "檔案小" }, { value: "high", label: "標準" }, { value: "very_high", label: "高畫質" }];

export function ExportDialog() {
	const editor = useEditor();
	const { exportOpen, setExportOpen } = useAssetsPanelStore();
	const [res, setRes] = useState(1080);
	const [quality, setQuality] = useState<ExportQuality>("high");
	const [run, setRun] = useState<{ progress: number; left: number | null } | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [file, setFile] = useState<File | null>(null);
	const stop = useRef(false);
	const project = editor.project.getActive();
	const { width, height } = project.settings.canvasSize;
	const scale = res / Math.min(width, height);
	const even = (n: number) => Math.round((n * scale) / 2) * 2;

	// 剪短影片後配樂不會跟著變短，結尾的淡出會被切掉，匯出前先提醒
	const total = editor.timeline.getTotalDuration();
	const songs = new Set(editor.media.getAssets().filter((a) => a.type === "audio").map((a) => a.id));
	const over = Math.max(0, ...editor.timeline.getTracks().flatMap((t) => (t.type === "audio" && !t.muted ? t.elements : [])).filter((e) => !e.muted && e.volume > 0 && e.startTime < total && "mediaId" in e && songs.has(e.mediaId)).map((e) => e.startTime + e.duration - total));

	const start = async () => {
		stop.current = false;
		setError(null);
		setFile(null);
		setRun({ progress: 0, left: null });
		const began = performance.now();
		const wake = await navigator.wakeLock?.request("screen").catch(() => null);
		const result = await editor.project.export({ options: { format: "mp4", quality, fps: project.settings.fps, includeAudio: true, width: even(width), height: even(height),
			onProgress: ({ progress }) => { const t = (performance.now() - began) / 1000; setRun({ progress, left: progress > 0.08 && t > 3 ? (t / progress) * (1 - progress) : null }); }, onCancel: () => stop.current } });
		void wake?.release();
		setRun(null);
		if (result.cancelled) return;
		if (!result.success || !result.buffer) { setError(result.error ?? "匯出沒有完成"); return; }
		const out = new File([result.buffer], `${project.metadata.name}.mp4`, { type: "video/mp4" });
		setFile(out);
		saveBlob(out, out.name);
		(window as unknown as { countUse?: (name: string) => void }).countUse?.("影片剪輯：匯出");
	};
	const canShare = file && navigator.canShare?.({ files: [file] });
	const close = (open: boolean) => { if (run) return; setExportOpen(open); if (!open) { setFile(null); setError(null); } };

	return (
		<Dialog open={exportOpen} onOpenChange={close}>
			<DialogContent onInteractOutside={(e) => { if (run) e.preventDefault(); }}>
				<DialogHeader className="border-0">
					<DialogTitle>{file ? "影片做好了" : run ? "匯出中" : "匯出影片"}</DialogTitle>
					<DialogDescription className="num">{file ? `${(file.size / 1048576).toFixed(1)} MB，已存到「下載」資料夾。` : `MP4，${even(width)}×${even(height)}，${project.settings.fps} fps，長度 ${formatTimeCode({ timeInSeconds: editor.timeline.getTotalDuration(), format: "MM:SS" })}`}</DialogDescription>
				</DialogHeader>
				<DialogBody className="gap-4">
					{file ? (
						<div className="flex flex-wrap gap-2">
							{canShare && <Button onClick={() => void navigator.share({ files: [file] }).catch(() => undefined)}>存到照片或分享</Button>}
							<Button variant={canShare ? "outline" : "default"} onClick={() => saveBlob(file, file.name)}>再下載一次</Button>
							<Button variant="outline" onClick={() => close(false)}>繼續剪輯</Button>
						</div>
					) : run ? (
						<div className="flex flex-col gap-3" role="status">
							<div className="num flex justify-between"><span>{Math.floor(run.progress * 100)}%</span><span className="dim">{run.left !== null && `大約還要 ${run.left > 90 ? `${Math.ceil(run.left / 60)} 分鐘` : `${Math.ceil(run.left)} 秒`}`}</span></div>
							<Progress value={run.progress * 100} />
							<p className="dim">請把這個分頁留在最前面，切走會變慢或暫停。</p>
							<Button variant="outline" onClick={() => { stop.current = true; }}>取消匯出</Button>
						</div>
					) : (
						<>
							<div><p className="dim mb-2 text-sm">解析度</p><Opts label="解析度" cols={3} value={res} options={RES} onPick={setRes} />{res === 2160 && <p className="dim mt-2 text-sm">素材本身要有 4K 才會更清楚，匯出時間約 4 倍，手機可能跑不動。</p>}</div>
							<div><p className="dim mb-2 text-sm">畫質</p><Opts label="畫質" cols={3} value={quality} options={QUALITY} onPick={setQuality} /></div>
							{over > 0.2 && <p className="border-primary border-l-2 pl-2">配樂比畫面長 {over.toFixed(1)} 秒，結尾會突然停掉。想要淡出，先點選配樂，按「配合影片長度」。</p>}
							{error && <p className="border-destructive border-l-2 pl-2" role="alert">{error}</p>}
							<Button onClick={start}>{error ? "再試一次" : "開始匯出"}</Button>
						</>
					)}
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
