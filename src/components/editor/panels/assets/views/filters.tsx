import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Group, Range, usePatch } from "@/components/ui/fields";
import { LOOK_SLIDERS, LOOKS, resolveLook } from "@/constants/look-constants";
import { useEditor } from "@/hooks/use-editor";
import { gradeImage } from "@/services/renderer/color-grade";
import type { ImageElement, Look, VideoElement } from "@/types/timeline";

const EMPTY: Look = { preset: "none", amount: 80 };

export function FiltersView() {
	const editor = useEditor();
	const tracks = editor.timeline.getTracks();
	const visual = tracks.flatMap((t) => (t.type === "video" ? t.elements.map((el) => ({ trackId: t.id, el: el as VideoElement | ImageElement })) : []));
	const picked = new Set(editor.selection.getSelectedElements().map((e) => e.elementId));
	const chosen = visual.filter((v) => picked.has(v.el.id));
	const scope = chosen.length > 0 ? chosen : visual;
	const { live, commit } = usePatch(scope.map((v) => ({ trackId: v.trackId, elementId: v.el.id })));
	const look = scope[0]?.el.look ?? EMPTY;
	const now = editor.playback.getCurrentTime();
	const sample = chosen[0] ?? visual.find((v) => now >= v.el.startTime && now < v.el.startTime + v.el.duration) ?? visual[0];
	const thumb = sample && editor.media.getAssets().find((a) => a.id === sample.el.mediaId);

	if (visual.length === 0) return <p className="text-muted-foreground p-4 text-sm">先匯入影片或照片，這裡會用你的畫面顯示每種濾鏡的樣子。</p>;
	const set = (patch: Partial<Look>) => ({ look: { ...look, ...patch } });
	return (
		<div>
			<div className="flex flex-col gap-4 p-4">
				<p className="text-muted-foreground text-sm">{chosen.length > 0 ? `套用到選取的 ${chosen.length} 段。` : "套用到整支影片。只想改一段，就先在時間軸點選它。"}</p>
				<Swatches url={thumb?.thumbnailUrl ?? thumb?.url} active={look.preset} onPick={(preset) => commit(set({ preset }))} />
				{look.preset !== "none" && <Range label="濾鏡強度" value={look.amount} min={0} max={100} unit="%" reset={80} onLive={(v) => live(set({ amount: v }))} onCommit={(v) => commit(set({ amount: v }))} />}
			</div>
			<Group title="自己調" action={<Button variant="link" onClick={() => commit({ look: undefined })}>全部還原</Button>}>
				{LOOK_SLIDERS.map((s) => (
					<Range key={s.key} label={s.label} value={look[s.key] ?? 0} min={s.min} max={100} reset={0} onLive={(v) => live(set({ [s.key]: v }))} onCommit={(v) => commit(set({ [s.key]: v }))} />
				))}
			</Group>
		</div>
	);
}

function Swatches({ url, active, onPick }: { url?: string; active: string; onPick: (id: string) => void }) {
	const refs = useRef(new Map<string, HTMLCanvasElement>());
	useEffect(() => {
		if (!url) return;
		let live = true;
		const img = new Image();
		img.onload = () => {
			if (!live) return;
			const base = document.createElement("canvas");
			base.width = 160;
			base.height = 120;
			const k = Math.max(160 / img.naturalWidth, 120 / img.naturalHeight);
			base.getContext("2d")?.drawImage(img, (160 - img.naturalWidth * k) / 2, (120 - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
			for (const l of LOOKS) {
				const look = resolveLook({ preset: l.id, amount: 80 });
				refs.current.get(l.id)?.getContext("2d")?.drawImage(look ? gradeImage({ source: base, width: 160, height: 120, look }) : base, 0, 0);
			}
		};
		img.src = url;
		return () => { live = false; };
	}, [url]);
	return (
		<div className="grid grid-cols-3 gap-2" data-tour="looks">
			{LOOKS.map((l) => (
				<button key={l.id} type="button" aria-pressed={active === l.id} onClick={() => onPick(l.id)} className={`border p-1 text-sm ${active === l.id ? "border-primary bg-secondary font-medium" : "hover:bg-accent"}`}>
					<canvas ref={(n) => { if (n) refs.current.set(l.id, n); }} width={160} height={120} className="bg-field block w-full" /><span className="block pt-1">{l.name}</span>
				</button>
			))}
		</div>
	);
}
