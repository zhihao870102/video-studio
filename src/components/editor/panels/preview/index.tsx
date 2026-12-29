import { useEffect, useMemo, useRef } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { FullScreenIcon, PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { useContainerSize } from "@/hooks/use-container-size";
import { useEditor } from "@/hooks/use-editor";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { invokeAction } from "@/lib/actions";
import { saveBlob } from "@/lib/download";
import { formatTimeCode, getLastFrameTime } from "@/lib/time";
import { CanvasRenderer } from "@/services/renderer/canvas-renderer";
import { buildScene } from "@/services/renderer/scene-builder";
import { cn } from "@/utils/ui";
import { PreviewInteractionOverlay } from "./preview-interaction-overlay";

/** 影片畫面。預覽畫布只開到螢幕上看得到的大小，匯出時才用完整尺寸。 */
function Stage() {
	const editor = useEditor();
	const box = useRef<HTMLDivElement>(null);
	const canvas = useRef<HTMLCanvasElement>(null);
	/** 換場景時舊的那一格可能還在畫，要等它畫完，兩次繪製不能共用同一張畫布 */
	const busy = useRef(false);
	const area = useContainerSize({ containerRef: box });
	const { canvasSize, fps, background } = editor.project.getActive().settings;
	const { width, height } = canvasSize;
	const tracks = editor.timeline.getTracks();
	const assets = editor.media.getAssets();
	const scene = useMemo(() => buildScene({ tracks, mediaAssets: assets, duration: editor.timeline.getTotalDuration(), canvasSize: { width, height }, fitCanvasSize: { width, height }, background }), [tracks, assets, width, height, background, editor]);
	const k = area.width && area.height ? Math.min((area.width - 4) / width, (area.height - 4) / height) : 0;
	const size = { width: Math.floor(width * k), height: Math.floor(height * k) };
	const ratio = k ? Math.min(1, Math.ceil(k * (window.devicePixelRatio || 1) * 8) / 8) : 0.25;
	const renderer = useMemo(() => new CanvasRenderer({ width, height, fps, ratio }), [width, height, fps, ratio]);

	useEffect(() => { editor.renderer.setRenderTree({ renderTree: scene }); }, [editor, scene]);
	useEffect(() => {
		let raf = 0;
		let shown = -1;
		let alive = true;
		const tick = () => {
			raf = requestAnimationFrame(tick);
			if (busy.current || !canvas.current) return;
			const time = Math.min(editor.playback.getCurrentTime(), getLastFrameTime({ duration: scene.duration, fps }));
			const frame = Math.floor(time * fps + 1e-4);
			if (frame === shown) return;
			busy.current = true;
			shown = frame;
			renderer.render({ node: scene, time: Math.max(0, time) }).then(() => {
				if (alive) canvas.current?.getContext("2d")?.drawImage(renderer.canvas, 0, 0);
			}).catch((e) => console.warn("預覽這一格失敗", e)).finally(() => { busy.current = false; });
		};
		raf = requestAnimationFrame(tick);
		return () => { alive = false; cancelAnimationFrame(raf); };
	}, [editor, scene, renderer, fps]);

	const empty = editor.timeline.getTotalDuration() === 0;
	return (
		<div ref={box} className="relative grid size-full min-h-0 place-items-center overflow-hidden">
			<div className="relative" style={size}>
				<canvas ref={canvas} width={renderer.canvas.width} height={renderer.canvas.height} className="block bg-black" style={size} />
				{empty ? <p className="text-muted-foreground absolute inset-0 grid place-content-center p-4 text-center text-sm">匯入影片後，畫面會出現在這裡</p> : <PreviewInteractionOverlay canvasRef={canvas} displaySize={size} />}
			</div>
		</div>
	);
}

export function PreviewPanel({ compact = false }: { compact?: boolean }) {
	const editor = useEditor();
	const ref = useRef<HTMLDivElement>(null);
	const { isFullscreen, toggleFullscreen } = useFullscreen({ containerRef: ref });
	const playing = editor.playback.getIsPlaying();
	const time = (t: number) => { const s = Math.floor(t * 10) / 10; return `${formatTimeCode({ timeInSeconds: s, format: "MM:SS" })}.${Math.floor((s % 1) * 10 + 1e-6)}`; };
	const snapshot = async () => {
		const tree = editor.renderer.getRenderTree();
		if (!tree) return;
		const { canvasSize, fps } = editor.project.getActive().settings;
		const r = new CanvasRenderer({ ...canvasSize, fps, quality: "high" });
		await r.render({ node: tree, time: Math.min(editor.playback.getCurrentTime(), Math.max(0, tree.duration - 0.001)) });
		r.canvas.toBlob((blob) => { if (blob) saveBlob(blob, `${editor.project.getActive().metadata.name}_封面.jpg`); }, "image/jpeg", 0.95);
	};
	return (
		<div ref={ref} className="bg-stage flex h-full min-h-0 min-w-0 flex-col" data-tour="preview">
			<div className="min-h-0 flex-1 p-2"><Stage /></div>
			<div className={cn("bg-background flex h-12 shrink-0 items-center gap-2 border-t px-3", compact && "h-11")}>
				<Button variant="ghost" size="icon" onMouseDown={(e) => e.preventDefault()} onClick={() => invokeAction("toggle-play")} aria-label={playing ? "暫停" : "播放"} title="播放／暫停（空白鍵）"><HugeiconsIcon icon={playing ? PauseIcon : PlayIcon} className="!size-5" /></Button>
				<span className="num text-sm">{time(editor.playback.getCurrentTime())}<span className="dim">／{time(editor.timeline.getTotalDuration())}</span></span>
				<span className="flex-1" />
				{!compact && <Button variant="ghost" size="sm" onClick={() => void snapshot()} disabled={editor.timeline.getTotalDuration() === 0} title="把目前這一格存成圖片，可以當封面">存成封面</Button>}
				{document.fullscreenEnabled && <Button variant="ghost" size="icon" onClick={toggleFullscreen} aria-label={isFullscreen ? "離開全螢幕" : "全螢幕"} title="全螢幕"><HugeiconsIcon icon={FullScreenIcon} className="!size-5" /></Button>}
			</div>
		</div>
	);
}
