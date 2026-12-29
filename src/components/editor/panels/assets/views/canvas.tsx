import { Group, Opts, Range } from "@/components/ui/fields";
import { DEFAULT_BLUR_INTENSITY, RATIOS } from "@/constants/project-constants";
import { useEditor } from "@/hooks/use-editor";
import { UpdateProjectSettingsCommand } from "@/lib/commands/project";
import type { TextElement } from "@/types/timeline";

export function CanvasView() {
	const editor = useEditor();
	const { settings } = editor.project.getActive();
	const { width, height } = settings.canvasSize;
	const bg = settings.background;
	const ratio = RATIOS.find((r) => Math.abs(r.width / r.height - width / height) < 0.01);
	const change = (id: string) => {
		const next = RATIOS.find((r) => r.id === id);
		if (!next || next.id === ratio?.id) return;
		// 換比例時，位置依畫面大小等比移動，字幕才會留在原本的高度
		const kx = next.width / width;
		const ky = next.height / height;
		editor.timeline.commitTracks(editor.timeline.getTracks().map((t) => ({ ...t, elements: t.elements.map((e) => ("transform" in e ? { ...e, transform: { ...(e as TextElement).transform, position: { x: (e as TextElement).transform.position.x * kx, y: (e as TextElement).transform.position.y * ky } } } : e)) }) as typeof t), new UpdateProjectSettingsCommand({ canvasSize: { width: next.width, height: next.height }, originalCanvasSize: null }));
	};
	const setBg = (background: typeof bg) => editor.project.updateSettings({ settings: { background } });
	return (
		<div>
			<Group title="影片比例">
				<div className="opts" style={{ gridTemplateColumns: "1fr" }} role="group" aria-label="影片比例">
					{RATIOS.map((r) => (
						<button key={r.id} type="button" aria-pressed={ratio?.id === r.id} onClick={() => change(r.id)} className="flex items-center gap-3 !px-3 text-left">
							<span className="grid w-8 shrink-0 place-items-center"><i className="block border-2 border-current" style={{ width: (22 * r.width) / Math.max(r.width, r.height), height: (22 * r.height) / Math.max(r.width, r.height) }} /></span>
							<span className="min-w-0"><span className="block">{r.label}</span><span className="text-muted-foreground block text-xs font-normal">{r.note}</span></span>
						</button>
					))}
				</div>
			</Group>
			<Group title="畫面沒填滿時，後面放什麼">
				<Opts label="背景" cols={3} value={bg.type === "blur" ? "blur" : bg.color.toLowerCase() === "#000000" ? "black" : "color"} onPick={(v) => setBg(v === "blur" ? { type: "blur", blurIntensity: DEFAULT_BLUR_INTENSITY } : { type: "color", color: v === "black" ? "#000000" : "#ece7dc" })}
					options={[{ value: "blur", label: "模糊畫面" }, { value: "black", label: "黑色" }, { value: "color", label: "自訂顏色" }]} />
				{bg.type === "blur" && <Range label="模糊程度" value={bg.blurIntensity} min={4} max={30} onCommit={(v) => setBg({ type: "blur", blurIntensity: v })} />}
				{bg.type === "color" && bg.color.toLowerCase() !== "#000000" && <input type="color" className="fld" aria-label="背景顏色" value={bg.color} onChange={(e) => setBg({ type: "color", color: e.target.value })} />}
				<p className="text-muted-foreground text-sm">不想留邊，就點選片段，在右邊選「填滿畫面」。</p>
			</Group>
		</div>
	);
}
