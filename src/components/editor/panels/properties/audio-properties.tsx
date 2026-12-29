import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Check, Group, Opts, Range, usePatch } from "@/components/ui/fields";
import { fitMusic } from "@/components/editor/panels/assets/views/audio";
import { useEditor } from "@/hooks/use-editor";
import type { AudioElement } from "@/types/timeline";
import { generateUUID } from "@/utils/id";
import { type Item, SPEEDS } from "./clip-properties";

export function AudioProperties({ items }: { items: Item<AudioElement>[] }) {
	const editor = useEditor();
	const { live, commit } = usePatch(items);
	const el = items[0].el;
	const byId = new Map(items.map((i) => [i.elementId, i.el]));
	const seconds = (v: number) => `${v.toFixed(1)} 秒`;
	const over = el.startTime + el.duration - editor.timeline.getTotalDuration();
	const fit = () => {
		const next = fitMusic(editor.timeline.getTracks(), el.id, generateUUID);
		if (next) editor.timeline.commitTracks(next);
		else toast("音樂的起點已經在影片結尾之後，先把它往前拖");
	};
	return (
		<>
			<Group title="音量">
				<Range label="音量" value={Math.round((el.muted ? 0 : el.volume) * 100)} min={0} max={200} unit="%" reset={100} onLive={(v) => live({ volume: v / 100, muted: v === 0 })} onCommit={(v) => commit({ volume: v / 100, muted: v === 0 })} />
				<div className="grid grid-cols-2 gap-2">
					<Button variant="outline" size="sm" onClick={() => commit({ volume: 0.2, muted: false })}>有人說話 20%</Button>
					<Button variant="outline" size="sm" onClick={() => commit({ volume: 0.7, muted: false })}>純音樂 70%</Button>
				</div>
				<Range label="淡入" value={el.fadeIn ?? 0} min={0} max={5} step={0.1} format={seconds} reset={0} onCommit={(v) => commit({ fadeIn: v })} />
				<Range label="淡出" value={el.fadeOut ?? 0} min={0} max={5} step={0.1} format={seconds} reset={0} onCommit={(v) => commit({ fadeOut: v })} />
			</Group>
			{items.length === 1 && (
				<Group title="長度">
					<Button variant="outline" onClick={fit}>配合影片長度</Button>
					{over > 0.2 && <p className="border-l-2 border-primary pl-2 text-sm">音樂比畫面長 {over.toFixed(1)} 秒，多的部分不會匯出。</p>}
					<p className="text-muted-foreground text-sm">太長就剪到影片結束並淡出，太短就重複接上。</p>
				</Group>
			)}
			<Group title="速度">
				<Opts label="播放速度" value={el.playbackRate ?? 1} options={SPEEDS} onPick={(rate) => commit((t) => { const e = byId.get(t.elementId) ?? el; return { playbackRate: rate, duration: (e.duration * (e.playbackRate ?? 1)) / rate }; })} />
				<Check checked={!!el.muted} onChange={(v) => commit({ muted: v })}>靜音</Check>
			</Group>
		</>
	);
}
