import { useId, useRef, type ReactNode } from "react";
import { useEditor } from "@/hooks/use-editor";
import type { TimelineTrack } from "@/types/timeline";

export interface Target { trackId: string; elementId: string }
type Patch = Record<string, unknown>;

/** 拖曳時即時更新畫面，放開才記一步，按一次復原就回到拖曳前。 */
export function usePatch(targets: Target[]) {
	const editor = useEditor();
	const start = useRef<TimelineTrack[] | null>(null);
	const build = (patch: Patch | ((t: Target) => Patch)) => targets.map((t) => ({ ...t, updates: typeof patch === "function" ? patch(t) : patch }));
	const api = {
		live(patch: Patch | ((t: Target) => Patch)) {
			start.current ??= editor.timeline.getTracks();
			editor.timeline.updateElements({ updates: build(patch), pushHistory: false });
		},
		commit(patch: Patch | ((t: Target) => Patch)) {
			const before = start.current ?? undefined;
			start.current = null;
			editor.timeline.updateElements({ updates: build(patch), before });
		},
		/** 離開欄位時用：沒有改過就不記步驟 */
		settle(patch: Patch) { if (start.current) api.commit(patch); },
	};
	return api;
}

export function Range({ label, value, min, max, step = 1, unit = "", format, onLive, onCommit, reset }: {
	label: string; value: number; min: number; max: number; step?: number; unit?: string; format?: (v: number) => string;
	onLive?: (v: number) => void; onCommit: (v: number) => void; reset?: number;
}) {
	const id = useId();
	const dirty = useRef(false);
	const shown = format ? format(value) : `${Math.round(value * 100) / 100}${unit}`;
	const done = (v: number) => { if (dirty.current) { dirty.current = false; onCommit(v); } };
	return (
		<div>
			<div className="flex items-baseline justify-between text-sm">
				<label htmlFor={id} className="text-muted-foreground">{label}</label>
				<span className="num">{shown}</span>
			</div>
			<input id={id} className="rng" type="range" min={min} max={max} step={step} value={value}
				style={{ "--p": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
				onChange={(e) => { dirty.current = true; const v = Number(e.target.value); if (onLive) onLive(v); else done(v); }}
				onPointerUp={(e) => done(Number(e.currentTarget.value))}
				onKeyUp={(e) => done(Number(e.currentTarget.value))}
				onBlur={(e) => done(Number(e.currentTarget.value))}
				onDoubleClick={() => { if (reset !== undefined) { dirty.current = false; onCommit(reset); } }}
				title={reset !== undefined ? "按兩下恢復預設" : undefined}
			/>
		</div>
	);
}

export function Group({ title, children, action, tour }: { title: string; children: ReactNode; action?: ReactNode; tour?: string }) {
	return (
		<section className="border-b px-4 py-4" data-tour={tour}>
			<div className="mb-2 flex min-h-6 items-center justify-between"><h3 className="text-sm font-medium">{title}</h3>{action}</div>
			<div className="flex flex-col gap-2">{children}</div>
		</section>
	);
}

export function Opts<T extends string | number>({ value, options, onPick, cols = 4, label }: {
	value: T | null; options: { value: T; label: string }[]; onPick: (v: T) => void; cols?: number; label: string;
}) {
	return (
		<div className="opts" role="group" aria-label={label} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
			{options.map((o) => <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onPick(o.value)}>{o.label}</button>)}
		</div>
	);
}

export function Check({ checked, onChange, children, disabled }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; disabled?: boolean }) {
	return <label className="ck"><input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>;
}
