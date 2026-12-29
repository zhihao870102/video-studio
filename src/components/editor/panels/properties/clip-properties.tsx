import { Button } from "@/components/ui/button";
import { Check, Group, Opts, Range, usePatch } from "@/components/ui/fields";
import { useEditor } from "@/hooks/use-editor";
import { useAssetsPanelStore } from "@/stores/assets-panel-store";
import type { ImageElement, Transform, VideoElement } from "@/types/timeline";

export type Item<T> = { trackId: string; elementId: string; el: T };
export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 4].map((value) => ({ value, label: `${value}×` }));

export function ClipProperties({ items }: { items: Item<VideoElement | ImageElement>[] }) {
	const editor = useEditor();
	const { setActiveTab, setSheet } = useAssetsPanelStore();
	const { live, commit } = usePatch(items);
	const el = items[0].el;
	const byId = new Map(items.map((i) => [i.elementId, i.el]));
	const { canvasSize } = editor.project.getActive().settings;
	const assets = new Map(editor.media.getAssets().map((a) => [a.id, a]));
	const coverScale = (e: VideoElement | ImageElement) => {
		const a = assets.get(e.mediaId);
		if (!a?.width || !a.height) return 1;
		const kx = canvasSize.width / a.width;
		const ky = canvasSize.height / a.height;
		return Math.max(kx, ky) / Math.min(kx, ky);
	};
	const move = (patch: Partial<Transform>) => (t: { elementId: string }) => ({ transform: { ...(byId.get(t.elementId) ?? el).transform, ...patch } });
	const cover = coverScale(el);
	const centered = el.transform.position.x === 0 && el.transform.position.y === 0;
	const fit = centered && Math.abs(el.transform.scale - 1) < 0.005 ? "contain" : centered && Math.abs(el.transform.scale - cover) < 0.005 ? "cover" : null;
	const video = el.type === "video" ? el : null;
	const seconds = (v: number) => `${v.toFixed(1)} 秒`;

	return (
		<>
			<Group title="畫面" tour="fit">
				<Opts label="畫面大小" cols={2} value={fit} options={[{ value: "contain", label: "完整顯示" }, { value: "cover", label: "填滿畫面" }]}
					onPick={(v) => commit((t) => ({ transform: { ...(byId.get(t.elementId) ?? el).transform, position: { x: 0, y: 0 }, scale: v === "cover" ? coverScale(byId.get(t.elementId) ?? el) : 1 } }))} />
				<Range label="縮放" value={Math.round(el.transform.scale * 100)} min={20} max={400} unit="%" reset={100} onLive={(v) => live(move({ scale: v / 100 }))} onCommit={(v) => commit(move({ scale: v / 100 }))} />
				<Range label="旋轉" value={Math.round(el.transform.rotate)} min={-180} max={180} unit="°" reset={0} onLive={(v) => live(move({ rotate: v }))} onCommit={(v) => commit(move({ rotate: v }))} />
				<div className="grid grid-cols-2 gap-2">
					<Button variant={el.transform.flipX ? "secondary" : "outline"} size="sm" aria-pressed={!!el.transform.flipX} onClick={() => commit(move({ flipX: !el.transform.flipX }))}>左右翻轉</Button>
					<Button variant="outline" size="sm" onClick={() => { setActiveTab("filters"); setSheet("filters"); }}>濾鏡與調色</Button>
				</div>
				<p className="text-muted-foreground text-sm">位置可以直接在畫面上拖曳。</p>
			</Group>
			{video && (
				<>
					<Group title="速度">
						<Opts label="播放速度" value={video.playbackRate ?? 1} options={SPEEDS} onPick={(rate) => commit((t) => { const e = byId.get(t.elementId); if (e?.type !== "video") return {}; return { playbackRate: rate, duration: (e.duration * (e.playbackRate ?? 1)) / rate }; })} />
						<Check checked={!!video.reversed} onChange={(v) => commit({ reversed: v })}>倒著播</Check>
						{(video.playbackRate ?? 1) !== 1 && !video.muted && <p className="text-muted-foreground text-sm">變速後人聲音調會改變，通常會關掉原音改放配樂。</p>}
					</Group>
					<Group title="原本的聲音">
						<Range label="音量" value={Math.round((video.muted ? 0 : (video.volume ?? 1)) * 100)} min={0} max={200} unit="%" reset={100} onLive={(v) => live({ volume: v / 100, muted: v === 0 })} onCommit={(v) => commit({ volume: v / 100, muted: v === 0 })} />
						<Range label="淡入" value={video.fadeIn ?? 0} min={0} max={5} step={0.1} format={seconds} reset={0} onCommit={(v) => commit({ fadeIn: v })} />
						<Range label="淡出" value={video.fadeOut ?? 0} min={0} max={5} step={0.1} format={seconds} reset={0} onCommit={(v) => commit({ fadeOut: v })} />
						<Button variant="outline" size="sm" onClick={() => editor.timeline.detachAudio({ elements: items.map(({ trackId, elementId }) => ({ trackId, elementId })) })}>把聲音分離成獨立一軌</Button>
					</Group>
				</>
			)}
			{!video && (
				<Group title="顯示多久">
					<Range label="時間" value={el.duration} min={0.5} max={20} step={0.1} format={seconds} onCommit={(v) => commit({ duration: v })} />
				</Group>
			)}
			<Group title="透明度">
				<Range label="不透明" value={Math.round(el.opacity * 100)} min={0} max={100} unit="%" reset={100} onLive={(v) => live({ opacity: v / 100 })} onCommit={(v) => commit({ opacity: v / 100 })} />
			</Group>
		</>
	);
}
