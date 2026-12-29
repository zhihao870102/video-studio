import { useEffect } from "react";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { EditorHeader } from "@/components/editor/editor-header";
import { ExportDialog } from "@/components/editor/export-dialog";
import { MobileEditor } from "@/components/editor/mobile/mobile-editor";
import { AssetsPanel } from "@/components/editor/panels/assets";
import { PreviewPanel } from "@/components/editor/panels/preview";
import { PropertiesPanel } from "@/components/editor/panels/properties";
import { Timeline } from "@/components/editor/panels/timeline";
import { EditorProvider } from "@/components/providers/editor-provider";
import { Guide } from "@/components/help/guide";
import { Tour } from "@/components/help/tour";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAssetsPanelStore } from "@/stores/assets-panel-store";

export function EditorPage({ id }: { id: string }) {
	return <EditorProvider projectId={id} key={id}><Shell /></EditorProvider>;
}

function Shell() {
	const mobile = useIsMobile();
	const { help, setHelp } = useAssetsPanelStore();
	useEffect(() => () => useAssetsPanelStore.setState({ sheet: null, exportOpen: false, help: null, activeTab: "media" }), []);
	return (
		<div className="flex h-dvh flex-col overflow-hidden">
			<EditorHeader />
			{mobile ? <MobileEditor /> : (
				<ResizablePanelGroup direction="vertical" autoSaveId="video-studio-rows" className="min-h-0 flex-1">
					<ResizablePanel defaultSize={62} minSize={35}>
						<ResizablePanelGroup direction="horizontal" autoSaveId="video-studio-cols">
							<ResizablePanel defaultSize={28} minSize={22} maxSize={42}><AssetsPanel /></ResizablePanel>
							<ResizableHandle />
							<ResizablePanel defaultSize={50} minSize={25}><PreviewPanel /></ResizablePanel>
							<ResizableHandle />
							<ResizablePanel defaultSize={22} minSize={18} maxSize={36}><aside aria-label="片段設定" className="scrollbar-thin h-full overflow-y-auto" data-tour="props"><PropertiesPanel /></aside></ResizablePanel>
						</ResizablePanelGroup>
					</ResizablePanel>
					<ResizableHandle />
					<ResizablePanel defaultSize={38} minSize={20}><Timeline /></ResizablePanel>
				</ResizablePanelGroup>
			)}
			<ExportDialog />
			<Guide open={help === "guide"} onClose={() => setHelp(null)} />
			{help === "tour" && <Tour mobile={mobile} onClose={() => setHelp(null)} />}
		</div>
	);
}
