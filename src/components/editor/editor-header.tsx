import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon, ArrowTurnBackwardIcon, ArrowTurnForwardIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { useEditor } from "@/hooks/use-editor";
import { useRouter } from "@/lib/navigation";
import { useAssetsPanelStore } from "@/stores/assets-panel-store";

export function EditorHeader() {
	const editor = useEditor();
	const router = useRouter();
	const { setExportOpen, setHelp } = useAssetsPanelStore();
	const [leaving, setLeaving] = useState(false);
	const leave = async () => {
		if (leaving) return;
		setLeaving(true);
		editor.playback.pause();
		try { await editor.project.prepareExit(); } catch (e) { console.error(e); }
		router.push("/");
	};
	return (
		<header className="bg-head flex h-[61px] shrink-0 items-center gap-1 border-b px-2 md:gap-2 md:px-3">
			<Button variant="ghost" size="icon" onClick={leave} disabled={leaving} aria-label="回到影片列表" title="回到影片列表"><HugeiconsIcon icon={ArrowLeft02Icon} className="!size-5" /></Button>
			<span className="t-site mr-2 flex items-center gap-[9px] max-lg:hidden"><img src="icon.svg?v=2" alt="" width={26} height={26} className="size-[26px] shrink-0" />影片剪輯</span>
			<NameField />
			<span className="flex-1" />
			<div className="flex" data-tour="undo">
				<Button variant="ghost" size="icon" disabled={!editor.command.canUndo()} onClick={() => editor.command.undo()} aria-label="復原" title="復原（Ctrl+Z）"><HugeiconsIcon icon={ArrowTurnBackwardIcon} className="!size-5" /></Button>
				<Button variant="ghost" size="icon" disabled={!editor.command.canRedo()} onClick={() => editor.command.redo()} aria-label="重做" title="重做（Ctrl+Shift+Z）"><HugeiconsIcon icon={ArrowTurnForwardIcon} className="!size-5" /></Button>
			</div>
			<Button variant="ghost" size="sm" onClick={() => setHelp("guide")}>教學</Button>
			<Button size="sm" className="px-5" data-tour="export" onClick={() => { editor.playback.pause(); setExportOpen(true); }} disabled={editor.timeline.getTotalDuration() === 0}>匯出</Button>
		</header>
	);
}

function NameField() {
	const editor = useEditor();
	const project = editor.project.getActive();
	const save = (value: string) => { const name = value.trim(); if (name && name !== project.metadata.name) void editor.project.renameProject({ id: project.metadata.id, name }); };
	return <input key={project.metadata.name} defaultValue={project.metadata.name} maxLength={60} aria-label="影片名稱" onBlur={(e) => save(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur(); }}
		className="hover:border-input focus:border-input focus:bg-field h-9 min-w-0 max-w-64 flex-[1_1_6rem] truncate border border-transparent bg-transparent px-2 md:flex-none" />;
}
