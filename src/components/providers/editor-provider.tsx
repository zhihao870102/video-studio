import { type ReactNode, useEffect, useState } from "react";
import { useRouter } from "@/lib/navigation";
import { useEditor } from "@/hooks/use-editor";
import { useKeybindingsListener } from "@/hooks/use-keybindings";
import { useEditorActions } from "@/hooks/actions/use-editor-actions";
import { Button } from "@/components/ui/button";

export function EditorProvider({ projectId, children }: { projectId: string; children: ReactNode }) {
	const editor = useEditor();
	const router = useRouter();
	const [state, setState] = useState<"loading" | "ready" | "missing">("loading");
	useEffect(() => {
		let gone = false;
		setState("loading");
		editor.project.loadProject({ id: projectId }).then(() => { if (!gone) setState("ready"); }, () => { if (!gone) setState("missing"); });
		return () => { gone = true; };
	}, [projectId, editor]);
	if (state === "missing") {
		return (
			<div className="grid h-dvh place-content-center gap-4 p-6 text-center">
				<h1 className="t-item">找不到這支影片</h1>
				<p className="dim">影片只存在當初剪輯的那台裝置和瀏覽器裡，清除瀏覽資料也會一起刪除。</p>
				<Button className="mx-auto" onClick={() => router.push("/")}>回到影片列表</Button>
			</div>
		);
	}
	if (state === "loading" || !editor.project.getActiveOrNull()) return <div className="grid h-dvh place-content-center" role="status">開啟中</div>;
	return <><Bindings />{children}</>;
}

function Bindings() {
	const editor = useEditor();
	useEffect(() => {
		const leave = (e: BeforeUnloadEvent) => { if (editor.save.getIsDirty()) e.preventDefault(); };
		const hide = () => { if (document.visibilityState === "hidden" && editor.save.getIsDirty()) void editor.save.flush(); };
		window.addEventListener("beforeunload", leave);
		document.addEventListener("visibilitychange", hide);
		return () => { window.removeEventListener("beforeunload", leave); document.removeEventListener("visibilitychange", hide); };
	}, [editor]);
	useEditorActions();
	useKeybindingsListener();
	return null;
}
