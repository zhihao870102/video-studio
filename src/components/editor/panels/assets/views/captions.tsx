import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Group, Opts, Range } from "@/components/ui/fields";
import { Progress } from "@/components/ui/progress";
import { FONT_OPTIONS } from "@/constants/font-constants";
import { TEXT_STYLES } from "@/constants/text-constants";
import { detectDevice, SPEECH_LANGUAGES, SPEECH_MODELS, type Device } from "@/constants/transcription-constants";
import { useEditor } from "@/hooks/use-editor";
import { useFileUpload } from "@/hooks/use-file-upload";
import { buildCaptions, parseSrt, toSrt } from "@/lib/captions/chunks";
import { captionPatch, type CaptionLook, insertCaptions, isCaptionTrack } from "@/lib/captions/insert";
import { toTraditional } from "@/lib/captions/traditional";
import { saveBlob } from "@/lib/download";
import { extractSpeech } from "@/lib/media/speech-audio";
import { formatTimeCode } from "@/lib/time";
import { CancelledError, speechService } from "@/services/transcription/service";
import { useCaptionStore } from "@/stores/caption-store";
import type { TextElement } from "@/types/timeline";

export function CaptionsView() {
	const editor = useEditor();
	const { model, language, look, perLine, set, status, error } = useCaptionStore();
	const [device, setDevice] = useState<Device | null>(null);
	const [paste, setPaste] = useState("");
	useEffect(() => { void detectDevice().then(setDevice); }, []);

	const { width, height } = editor.project.getActive().settings.canvasSize;
	const max = perLine ?? (width < height ? 12 : 18);
	const tracks = editor.timeline.getTracks();
	// 分幾次貼上時每次各佔一軌，校對清單和 SRT 要把全部字幕軌都算進去
	const list = useMemo(() => tracks.filter(isCaptionTrack).flatMap((t) => t.elements.filter((e) => e.isCaption).map((e) => ({ trackId: t.id, el: e }))).sort((a, b) => a.el.startTime - b.el.startTime), [tracks]);
	// 手機記憶體小，載入大模型會讓分頁直接關掉
	const phone = matchMedia("(pointer: coarse)").matches;
	const models = SPEECH_MODELS.filter((m) => device && m.setup[device] && !(phone && m.id === "accurate"));
	const chosen = models.find((m) => m.id === model) ?? models.find((m) => m.id === (phone ? "fast" : device === "gpu16" ? "accurate" : "standard")) ?? models[0];
	const size = device && chosen ? chosen.setup[device]?.size : 0;

	const run = async () => {
		if (!chosen) return;
		const projectId = editor.project.getActive().metadata.id;
		const tracksAtStart = editor.timeline.getTracks();
		if (list.length > 0 && !confirm("重新辨識會換掉目前的字幕，你改過的字也會消失（可以按復原救回）。要繼續嗎？")) return;
		useCaptionStore.setState({ error: null, status: { text: "整理聲音", percent: null } });
		try {
			const audio = await extractSpeech({ tracks: tracksAtStart, mediaAssets: editor.media.getAssets(), duration: editor.timeline.getTotalDuration() });
			if (!audio) throw new Error("時間軸上沒有人聲可以辨識。請確認影片有聲音，而且沒有設成靜音。");
			const segments = await speechService.run({ audio, language, model: chosen.id, onStatus: (s) => useCaptionStore.setState({ status: s.step === "download"
				? { text: `下載辨識模型 ${Math.round(s.loaded / 1e6)}／${Math.round(s.total / 1e6)} MB，只有第一次需要`, percent: (s.loaded / s.total) * 100 }
				: { text: `辨識中 ${Math.round(s.done * 100)}%`, percent: s.done * 100, preview: s.text } }) });
			if (language === "zh" || language === "yue") for (const s of segments) s.text = await toTraditional(s.text);
			const chunks = buildCaptions(segments, max);
			if (editor.project.getActiveOrNull()?.metadata.id !== projectId) return;
			if (chunks.length === 0) throw new Error("沒有聽到說話的聲音。如果影片裡有人說話，可以換「精準」再試，或把配樂先靜音。");
			insertCaptions(editor, chunks, look, true);
			toast(`加上 ${chunks.length} 則字幕，請在下方校對`);
		} catch (e) {
			if (e instanceof CancelledError) return;
			console.error(e);
			const msg = e instanceof Error ? e.message : String(e);
			useCaptionStore.setState({ error: /fetch|network|Failed to load/i.test(msg) ? "模型下載失敗。請確認網路連線，再按一次會從頭下載。" : /memory|allocation|buffer/i.test(msg) ? "記憶體不足。請換「快速」，或關掉其他分頁再試。" : msg });
		} finally {
			useCaptionStore.setState({ status: null });
		}
	};
	const cancel = () => { speechService.cancel(); useCaptionStore.setState({ status: null }); };

	const restyle = (patch: Partial<CaptionLook>) => {
		const next = { ...look, ...patch };
		set({ look: next });
		if (list.length === 0) return;
		editor.timeline.commitTracks(editor.timeline.getTracks().map((t) => (isCaptionTrack(t) ? { ...t, elements: t.elements.map((e) => (e.isCaption ? { ...e, ...captionPatch(next, height, e) } : e)) } : t)));
	};
	const importSrt = (text: string) => {
		const chunks = parseSrt(text);
		if (chunks.length === 0) { toast("這個檔案裡找不到字幕時間，請確認是 SRT 格式"); return; }
		insertCaptions(editor, chunks, look, true);
	};
	const { openFilePicker, fileInputProps } = useFileUpload({ accept: ".srt,.vtt,text/plain", onFilesSelected: (f) => void f[0].text().then(importSrt) });
	const addLines = () => {
		const lines = paste.split("\n").map((l) => l.trim()).filter(Boolean);
		if (!lines.length) return;
		const from = editor.playback.getCurrentTime();
		let at = from;
		insertCaptions(editor, lines.map((text) => { const duration = Math.max(1.2, [...text].length * 0.24); const c = { text, startTime: at, duration }; at += duration; return c; }), look, false);
		setPaste("");
	};

	return (
		<div>
			<Group title="聽聲音自動上字幕" tour="speech">
				<label className="text-muted-foreground flex items-center justify-between gap-3 text-sm">影片裡說的是
					<select className="fld !w-32" value={language} disabled={!!status} onChange={(e) => set({ language: e.target.value })}>{SPEECH_LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}</select>
				</label>
				{models.length > 0 && <Opts label="準確度" cols={models.length} value={chosen?.id ?? null} options={models.map((m) => ({ value: m.id, label: m.label }))} onPick={(id) => { if (!status) set({ model: id }); }} />}
				<p className="text-muted-foreground text-sm">第一次要下載約 {size} MB，之後不用。聲音只在你的裝置處理，不會上傳。{device === "cpu" && "這台裝置沒有可用的顯示卡加速，會比較慢，長片請耐心等。"}</p>
				{status ? (
					<div className="flex flex-col gap-2" role="status">
						<p className="text-sm">{status.text}</p><Progress value={status.percent ?? 0} />
						{status.preview && <p className="text-muted-foreground line-clamp-2 text-sm">{status.preview}</p>}
						<Button variant="outline" onClick={cancel}>取消</Button>
					</div>
				) : <Button onClick={run} disabled={!chosen || editor.timeline.getTotalDuration() === 0}>{list.length > 0 ? "重新辨識" : "開始辨識"}</Button>}
				{error && <p className="border-destructive border-l-2 pl-2 text-sm" role="alert">{error}</p>}
			</Group>

			{list.length > 0 && (
				<Group title={`校對字幕（${list.length} 則）`} action={<Button variant="link" onClick={() => saveBlob(new Blob([toSrt(list.map(({ el: e }) => ({ text: e.content, startTime: e.startTime, duration: e.duration })))], { type: "text/plain" }), `${editor.project.getActive().metadata.name}.srt`)}>下載 SRT</Button>}>
					<p className="text-muted-foreground text-sm">點時間會跳到那一句。清空文字就會刪掉那則。</p>
					<ul className="m-0 list-none border-t p-0">{list.map(({ el, trackId }) => <Row key={el.id} el={el} trackId={trackId} />)}</ul>
				</Group>
			)}

			<Group title="字幕樣式">
				<div className="grid grid-cols-3 gap-2">
					{TEXT_STYLES.map((s) => (
						<button key={s.id} type="button" aria-pressed={look.styleId === s.id} onClick={() => restyle({ styleId: s.id })} className={`border p-1 text-sm ${look.styleId === s.id ? "border-primary bg-secondary font-medium" : "hover:bg-accent"}`}>
							<span className="grid h-11 place-items-center bg-[#6d7478]"><StyleSample style={s.style} /></span><span className="block pt-1">{s.name}</span>
						</button>
					))}
				</div>
				<label className="text-muted-foreground flex items-center justify-between gap-3 text-sm">字型
					<select className="fld !w-44" value={look.fontFamily} onChange={(e) => restyle({ fontFamily: e.target.value })}>{FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</select>
				</label>
				<Range label="大小" value={look.fontSize} min={3} max={10} step={0.5} onCommit={(v) => restyle({ fontSize: v })} />
				<Range label="離下緣多遠" value={look.bottom} min={4} max={60} unit="%" onCommit={(v) => restyle({ bottom: v })} />
				<Range label="每則最多幾個字" value={max} min={6} max={26} unit=" 字" onCommit={(v) => set({ perLine: v })} />
				<p className="text-muted-foreground text-sm">字數上限在下次辨識時生效。{width < height && "Reels 下方會被帳號名稱和按鈕蓋住，建議離下緣 16% 以上。"}</p>
			</Group>

			<Group title="已經有字幕了">
				<input {...fileInputProps} />
				<Button variant="outline" onClick={openFilePicker}>匯入 SRT 字幕檔</Button>
				<textarea className="fld" rows={4} value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="逐行貼上字幕" placeholder="或直接貼上文字，一行一則" />
				{paste.trim() && <Button variant="outline" onClick={addLines}>從播放線開始排上</Button>}
			</Group>
		</div>
	);
}

export function StyleSample({ style }: { style: (typeof TEXT_STYLES)[number]["style"] }) {
	const bg = style.backgroundColor === "transparent" ? undefined : `color-mix(in srgb, ${style.backgroundColor} ${(style.backgroundOpacity ?? 1) * 100}%, transparent)`;
	return <span className="px-1.5 text-base" style={{ color: style.color, background: bg, fontWeight: style.fontWeight === "bold" ? 700 : 400, WebkitTextStroke: style.stroke ? `3px ${style.stroke.color}` : undefined, paintOrder: "stroke fill", textShadow: style.shadow ? `0 1px 4px ${style.shadow.color}` : undefined }}>字幕</span>;
}

function Row({ el, trackId }: { el: TextElement; trackId: string }) {
	const editor = useEditor();
	const [draft, setDraft] = useState<string | null>(null);
	const now = editor.playback.getCurrentTime();
	const active = now >= el.startTime && now < el.startTime + el.duration;
	const save = () => {
		if (draft === null) return;
		const text = draft.trim();
		setDraft(null);
		if (text === el.content) return;
		if (!text) editor.timeline.deleteElements({ elements: [{ trackId, elementId: el.id }] });
		else editor.timeline.updateElements({ updates: [{ trackId, elementId: el.id, updates: { content: text } }] });
	};
	return (
		<li className={`flex items-start border-b ${active ? "bg-secondary" : ""}`}>
			<button type="button" className="num text-muted-foreground hover:text-foreground h-10 shrink-0 px-1 text-xs" onClick={() => { editor.playback.seek({ time: el.startTime + 0.02 }); editor.selection.setSelectedElements({ elements: [{ trackId, elementId: el.id }] }); }}>{formatTimeCode({ timeInSeconds: el.startTime, format: "MM:SS" })}</button>
			<textarea rows={1} aria-label="字幕內容" className="field-sizing-content min-h-10 w-full resize-none bg-transparent px-1 py-2.5 text-sm leading-5 outline-offset-[-2px]" value={draft ?? el.content}
				onFocus={() => editor.playback.seek({ time: el.startTime + 0.02 })} onChange={(e) => setDraft(e.target.value)} onBlur={save}
				onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); const next = e.currentTarget.closest("li")?.nextElementSibling?.querySelector("textarea"); e.currentTarget.blur(); next?.focus(); } }} />
		</li>
	);
}
