import { HugeiconsIcon } from "@hugeicons/react";
import { type Tab, TABS, useAssetsPanelStore } from "@/stores/assets-panel-store";
import { cn } from "@/utils/ui";
import { MediaView } from "./views/media";
import { AudioView } from "./views/audio";
import { TextView } from "./views/text";
import { CaptionsView } from "./views/captions";
import { TransitionsView } from "./views/transitions";
import { FiltersView } from "./views/filters";
import { CanvasView } from "./views/canvas";

export function PanelContent({ tab }: { tab: Tab }) {
	return (
		<>
			{tab === "media" && <MediaView />}
			{tab === "audio" && <AudioView />}
			{tab === "text" && <TextView />}
			{/* 字幕辨識可能要跑好幾分鐘，切到別的分頁時不能中斷，所以一直留著 */}
			<div className={tab === "captions" ? "contents" : "hidden"}><CaptionsView /></div>
			{tab === "transitions" && <TransitionsView />}
			{tab === "filters" && <FiltersView />}
			{tab === "canvas" && <CanvasView />}
		</>
	);
}

export function AssetsPanel() {
	const { activeTab, setActiveTab } = useAssetsPanelStore();
	return (
		<div className="flex h-full overflow-hidden">
			<div role="tablist" aria-label="工具" aria-orientation="vertical" className="bg-side flex w-[68px] shrink-0 flex-col overflow-y-auto border-r">
				{TABS.map((t) => (
					<button key={t.key} type="button" role="tab" data-tour={`tab-${t.key}`} aria-selected={activeTab === t.key} onClick={() => setActiveTab(t.key)}
						className={cn("flex min-h-[60px] flex-col items-center justify-center gap-1 border-l-2 border-transparent pr-0.5 text-sm", activeTab === t.key ? "border-primary bg-background font-medium" : "text-muted-foreground hover:text-foreground")}>
						<HugeiconsIcon icon={t.icon} className="size-5" />{t.label}
					</button>
				))}
			</div>
			<div role="tabpanel" className="scrollbar-thin min-w-0 flex-1 overflow-y-auto" data-tour="panel"><PanelContent tab={activeTab} /></div>
		</div>
	);
}
