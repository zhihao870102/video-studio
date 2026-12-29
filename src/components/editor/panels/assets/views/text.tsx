import { TITLE_TEMPLATES } from "@/constants/text-constants";
import { useEditor } from "@/hooks/use-editor";
import { buildTextElement } from "@/lib/timeline/element-utils";
import { InsertElementCommand } from "@/lib/commands/timeline";
import { useAssetsPanelStore } from "@/stores/assets-panel-store";
import { loadFontCss } from "@/lib/webfonts";
import { useEffect } from "react";

export function TextView() {
	const editor = useEditor();
	const setSheet = useAssetsPanelStore((s) => s.setSheet);
	useEffect(() => { for (const t of TITLE_TEMPLATES) if (t.patch.fontFamily) void loadFontCss(t.patch.fontFamily); }, []);
	const add = (t: (typeof TITLE_TEMPLATES)[number]) => {
		const { height } = editor.project.getActive().settings.canvasSize;
		const element = { ...buildTextElement({ raw: { content: t.sample, name: t.name }, startTime: editor.playback.getCurrentTime() }), ...t.patch, transform: { scale: 1, rotate: 0, position: { x: 0, y: height * t.y } } } as Parameters<typeof buildCommand>[0];
		const command = buildCommand(element);
		editor.command.execute({ command });
		const trackId = command.getTrackId();
		if (trackId) editor.selection.setSelectedElements({ elements: [{ trackId, elementId: command.getElementId() }] });
		setSheet("clip");
	};
	return (
		<div className="p-4">
			<p className="text-muted-foreground mb-4 text-sm">選一種加到播放線的位置，再改內容。畫面上可以直接拖曳位置、拉角落放大。</p>
			<div className="flex flex-col gap-2">
				{TITLE_TEMPLATES.map((t) => (
					<button key={t.id} type="button" onClick={() => add(t)} className="bg-field hover:border-primary flex min-h-[72px] items-center justify-between gap-2 border px-4 text-left">
						<span className="px-1" style={{ fontFamily: `"${t.patch.fontFamily ?? "Noto Sans TC"}"`, fontWeight: t.patch.fontWeight === "bold" ? 700 : 400, fontSize: 14 + (t.patch.fontSize ?? 5), color: t.patch.color, background: t.patch.backgroundColor }}>{t.sample}</span>
						<span className="text-muted-foreground shrink-0 text-sm">{t.name}</span>
					</button>
				))}
			</div>
		</div>
	);
}
const buildCommand = (element: ConstructorParameters<typeof InsertElementCommand>[0]["element"]) => new InsertElementCommand({ element, placement: { mode: "auto" } });
