import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { SlidersHorizontalIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useEditor } from "@/hooks/use-editor";
import { invokeAction } from "@/lib/actions";
import { TABS, useAssetsPanelStore } from "@/stores/assets-panel-store";
import { PanelContent } from "../panels/assets";
import { PreviewPanel } from "../panels/preview";
import { PropertiesPanel } from "../panels/properties";
import { useClipTools } from "../panels/timeline/timeline-toolbar";
import { MobileTimeline } from "./mobile-timeline/mobile-timeline";

export function MobileEditor() {
	const editor = useEditor();
	const { sheet, setSheet } = useAssetsPanelStore();
	const selected = editor.selection.getSelectedElements().length;
	const tools = useClipTools();
	useEffect(() => { if (selected === 0 && sheet === "clip") setSheet(null); }, [selected, sheet, setSheet]);
	const tab = TABS.find((t) => t.key === sheet);
	return (
		<>
			<div className={sheet ? "h-[38dvh] shrink-0" : "min-h-0 flex-1"}><PreviewPanel compact /></div>
			<div className="bg-side scrollbar-hidden flex shrink-0 overflow-x-auto border-y" data-tour="tools">
				<button type="button" disabled={selected === 0} onClick={() => setSheet("clip")} className="flex h-14 min-w-14 flex-col items-center justify-center gap-0.5 px-2 text-xs disabled:opacity-40"><HugeiconsIcon icon={SlidersHorizontalIcon} className="size-5" />調整</button>
				{tools.map((t) => <button key={t.action} type="button" disabled={t.disabled} aria-label={t.title} onClick={() => invokeAction(t.action as "split")} className="flex h-14 min-w-14 shrink-0 flex-col items-center justify-center gap-0.5 px-2 text-xs disabled:opacity-40"><HugeiconsIcon icon={t.icon} className="size-5" />{t.label}</button>)}
			</div>
			<div data-tour="timeline"><MobileTimeline /></div>
			<nav className="bg-head scrollbar-hidden flex shrink-0 overflow-x-auto border-t pb-[env(safe-area-inset-bottom)]" aria-label="工具">
				{TABS.map((t) => <button key={t.key} type="button" data-tour={`tab-${t.key}`} aria-pressed={sheet === t.key} onClick={() => setSheet(sheet === t.key ? null : t.key)} className="aria-pressed:text-primary flex h-14 min-w-13 flex-1 flex-col items-center justify-center gap-0.5 text-xs"><HugeiconsIcon icon={t.icon} className="size-5" />{t.label}</button>)}
			</nav>
			<Drawer open={!!sheet} onOpenChange={(o) => { if (!o) setSheet(null); }} shouldScaleBackground={false} modal={false}>
				<DrawerContent className="h-[calc(62dvh-56px)]" aria-describedby={undefined}>
					<DrawerHeader><DrawerTitle>{tab?.label ?? "調整片段"}</DrawerTitle><Button variant="link" onClick={() => setSheet(null)}>完成</Button></DrawerHeader>
					<div className="min-h-0 flex-1 overflow-y-auto border-t pb-[env(safe-area-inset-bottom)]" data-vaul-no-drag>{sheet === "clip" ? <PropertiesPanel /> : tab && <PanelContent tab={tab.key} />}</div>
				</DrawerContent>
			</Drawer>
		</>
	);
}
