import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Group, Opts, Range, usePatch } from "@/components/ui/fields";
import { StyleSample } from "@/components/editor/panels/assets/views/captions";
import { FONT_OPTIONS } from "@/constants/font-constants";
import { MAX_FONT_SIZE, MIN_FONT_SIZE, TEXT_STYLES } from "@/constants/text-constants";
import { useEditor } from "@/hooks/use-editor";
import type { TextElement, Transform } from "@/types/timeline";
import type { Item } from "./clip-properties";

const hex = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#000000");

export function TextProperties({ items }: { items: Item<TextElement>[] }) {
	const editor = useEditor();
	const { live, commit, settle } = usePatch(items);
	const el = items[0].el;
	const byId = new Map(items.map((i) => [i.elementId, i.el]));
	const [draft, setDraft] = useState<string | null>(null);
	const composing = useRef(false);
	const { height } = editor.project.getActive().settings.canvasSize;
	const move = (patch: Partial<Transform>) => (t: { elementId: string }) => ({ transform: { ...(byId.get(t.elementId) ?? el).transform, ...patch } });
	const styleId = TEXT_STYLES.find((s) => s.style.color === el.color && s.style.backgroundColor === el.backgroundColor && s.style.stroke?.color === el.stroke?.color && !!s.style.shadow === !!el.shadow)?.id;
	return (
		<>
			{items.length === 1 && (
				<Group title="文字內容">
					<textarea className="fld" rows={3} aria-label="文字內容" value={draft ?? el.content}
						onFocus={(e) => { if (el.content === "輸入文字") e.currentTarget.select(); }}
						onCompositionStart={() => { composing.current = true; }}
						onCompositionEnd={(e) => { composing.current = false; live({ content: e.currentTarget.value }); }}
						onChange={(e) => { setDraft(e.target.value); if (!composing.current) live({ content: e.target.value }); }}
						onBlur={() => { if (draft !== null) { commit({ content: draft }); setDraft(null); } }} />
				</Group>
			)}
			<Group title="樣式">
				<div className="grid grid-cols-3 gap-2">
					{TEXT_STYLES.map((s) => (
						<button key={s.id} type="button" aria-pressed={styleId === s.id} aria-label={s.name} title={s.name} onClick={() => commit(s.style)} className={`grid h-11 place-items-center border bg-[#6d7478] ${styleId === s.id ? "border-primary outline-primary outline-1" : ""}`}><StyleSample style={s.style} /></button>
					))}
				</div>
				<select className="fld" aria-label="字型" value={el.fontFamily} onChange={(e) => commit({ fontFamily: e.target.value })}>{FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</select>
				<Range label="大小" value={el.fontSize} min={MIN_FONT_SIZE} max={MAX_FONT_SIZE} step={0.5} onLive={(v) => live({ fontSize: v })} onCommit={(v) => commit({ fontSize: v })} />
				<div className="flex items-center gap-2 text-sm">
					<span className="text-muted-foreground">字色</span><input type="color" className="fld" aria-label="字色" value={hex(el.color)} onChange={(e) => live({ color: e.target.value })} onBlur={(e) => settle({ color: e.target.value })} />
					{el.stroke && <><span className="text-muted-foreground ml-2">邊色</span><input type="color" className="fld" aria-label="邊框顏色" value={hex(el.stroke.color)} onChange={(e) => live({ stroke: { ...el.stroke, color: e.target.value } })} onBlur={(e) => settle({ stroke: { ...el.stroke, color: e.target.value } })} /></>}
					{el.backgroundColor !== "transparent" && <><span className="text-muted-foreground ml-2">底色</span><input type="color" className="fld" aria-label="底色" value={hex(el.backgroundColor)} onChange={(e) => live({ backgroundColor: e.target.value })} onBlur={(e) => settle({ backgroundColor: e.target.value })} /></>}
				</div>
				{el.stroke && <Range label="邊框粗細" value={el.stroke.width} min={0.5} max={8} step={0.5} onLive={(v) => live({ stroke: { ...el.stroke, width: v } })} onCommit={(v) => commit({ stroke: { ...el.stroke, width: v } })} />}
				<Button variant={el.fontWeight === "bold" ? "secondary" : "outline"} size="sm" aria-pressed={el.fontWeight === "bold"} onClick={() => commit({ fontWeight: el.fontWeight === "bold" ? "normal" : "bold" })}>粗體</Button>
			</Group>
			<Group title="位置">
				<Opts label="對齊" cols={3} value={el.textAlign} options={[{ value: "left", label: "靠左" }, { value: "center", label: "置中" }, { value: "right", label: "靠右" }]} onPick={(textAlign) => commit({ textAlign })} />
				<div className="grid grid-cols-3 gap-2">
					{([["上方", -0.36], ["正中央", 0], ["下方", 0.34]] as const).map(([label, y]) => <Button key={label} variant="outline" size="sm" onClick={() => commit(move({ position: { x: 0, y: height * y } }))}>{label}</Button>)}
				</div>
				<Range label="旋轉" value={Math.round(el.transform.rotate)} min={-45} max={45} unit="°" reset={0} onLive={(v) => live(move({ rotate: v }))} onCommit={(v) => commit(move({ rotate: v }))} />
			</Group>
			<Group title="顯示多久"><Range label="時間" value={el.duration} min={0.3} max={20} step={0.1} format={(v) => `${v.toFixed(1)} 秒`} onCommit={(v) => commit({ duration: v })} /></Group>
		</>
	);
}
