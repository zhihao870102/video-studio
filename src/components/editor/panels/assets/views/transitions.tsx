import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Range } from "@/components/ui/fields";
import { DEFAULT_TRANSITION_DURATION, TRANSITION_PRESETS } from "@/constants/transition-constants";
import { useEditor } from "@/hooks/use-editor";
import { findAdjacentPairs } from "@/lib/timeline/transition-utils";
import type { TransitionType, VideoTrack } from "@/types/timeline";
import { generateUUID } from "@/utils/id";
import { useState } from "react";

/** 兩格示意圖：深色是前一段，主色是後一段 */
function Sketch({ type }: { type: TransitionType }) {
	const [kind, dir] = type.split("-");
	const vertical = dir === "up" || dir === "down";
	const first = dir === "right" || dir === "down";
	return (
		<svg viewBox="0 0 64 36" className="block w-full" aria-hidden="true">
			<rect width="64" height="36" fill="#5a5753" />
			{kind === "dissolve" && <><rect x="16" width="48" height="36" fill="var(--main)" opacity=".3" /><rect x="32" width="32" height="36" fill="var(--main)" opacity=".5" /><rect x="50" width="14" height="36" fill="var(--main)" /></>}
			{kind === "fade" && <><rect x="22" width="20" height="36" fill="#141414" /><rect x="42" width="22" height="36" fill="var(--main)" /></>}
			{(kind === "wipe" || kind === "slide") && (vertical ? <rect y={first ? 0 : 18} width="64" height="18" fill="var(--main)" /> : <rect x={first ? 0 : 32} width="32" height="36" fill="var(--main)" />)}
			{kind === "slide" && (vertical ? <path d={first ? "M32 6v20m-5-5 5 5 5-5" : "M32 30V10m-5 5 5-5 5 5"} stroke="#232527" strokeWidth="2" fill="none" /> : <path d={first ? "M22 18h20m-5-5 5 5-5 5" : "M42 18H22m5-5-5 5 5 5"} stroke="#232527" strokeWidth="2" fill="none" />)}
			{kind === "zoom" && (dir === "in" ? <><rect x="18" y="10" width="28" height="16" fill="var(--main)" /><path d="M10 6 4 3m50 3 6-3M10 30l-6 3m50-3 6 3" stroke="var(--main)" strokeWidth="1.5" /></> : <><rect x="8" y="4" width="48" height="28" fill="var(--main)" /><rect x="20" y="11" width="24" height="14" fill="#5a5753" /></>)}
		</svg>
	);
}

export function TransitionsView() {
	const editor = useEditor();
	const [seconds, setSeconds] = useState(DEFAULT_TRANSITION_DURATION);
	const main = editor.timeline.getTracks().find((t): t is VideoTrack => t.type === "video" && t.isMain);
	const pairs = main ? findAdjacentPairs({ track: main }) : [];
	const selected = new Set(editor.selection.getSelectedElements().map((e) => e.elementId));
	const scoped = pairs.filter((p) => selected.has(p.from.id));
	const targets = selected.size > 0 && scoped.length > 0 ? scoped : pairs;
	const current = main?.transitions?.filter((t) => targets.some((p) => p.from.id === t.fromElementId && p.to.id === t.toElementId)) ?? [];
	const currentType = current.length > 0 && current.every((t) => t.type === current[0].type) ? current[0].type : null;

	const write = (type: TransitionType | null, duration = seconds) => {
		if (!main || targets.length === 0) { toast("要有兩段以上接在一起的影片，才能加轉場"); return; }
		const keep = (main.transitions ?? []).filter((t) => !targets.some((p) => p.from.id === t.fromElementId && p.to.id === t.toElementId));
		const next = type ? targets.map((p) => ({ id: generateUUID(), type, duration: Math.min(duration, p.from.duration, p.to.duration), fromElementId: p.from.id, toElementId: p.to.id })) : [];
		editor.timeline.commitTracks(editor.timeline.getTracks().map((t) => (t.id === main.id ? { ...main, transitions: [...keep, ...next] } : t)));
		if (type) editor.playback.seek({ time: Math.max(0, targets[0].to.startTime - duration / 2 - 0.4) });
	};
	return (
		<div className="flex flex-col gap-4 p-4">
			<p className="text-muted-foreground text-sm">{targets === scoped ? "會加在選取片段的後面。" : `會加在全部 ${pairs.length} 個接縫。只想加一個，就先點選前面那段，或點時間軸接縫上的「＋」。`}</p>
			<div className="grid grid-cols-3 gap-2">
				{TRANSITION_PRESETS.map((p) => (
					<button key={p.type} type="button" aria-pressed={currentType === p.type} onClick={() => write(p.type)} className={`border p-1 text-sm ${currentType === p.type ? "border-primary bg-secondary font-medium" : "hover:bg-accent"}`}>
						<Sketch type={p.type} /><span className="block pt-1">{p.label}</span>
					</button>
				))}
			</div>
			<Range label="轉場長度" value={current[0]?.duration ?? seconds} min={0.2} max={2} step={0.1} unit=" 秒" onCommit={(v) => { setSeconds(v); if (currentType) write(currentType, v); }} />
			{current.length > 0 && <Button variant="outline" onClick={() => write(null)}>移除轉場</Button>}
		</div>
	);
}
