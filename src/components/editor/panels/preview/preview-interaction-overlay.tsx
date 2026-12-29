import { useRef } from "react";
import { useEditor } from "@/hooks/use-editor";
import { usePreviewInteraction } from "@/hooks/use-preview-interaction";
import { SelectionOverlay } from "./selection-overlay";
import { GuideLines } from "./guide-lines";

export function PreviewInteractionOverlay({
	canvasRef,
	displaySize,
}: {
	canvasRef: React.RefObject<HTMLCanvasElement | null>;
	displaySize: { width: number; height: number };
}) {
	const overlayRef = useRef<HTMLDivElement>(null);
	const {
		onPointerDown,
		onPointerMove,
		onPointerUp,
		onScaleStart,
		onResizeStart,
		isTransforming,
		activeGuides,
	} = usePreviewInteraction({ canvasRef, overlayRef });

	const { width: canvasWidth, height: canvasHeight } = useEditor().project.getActive().settings.canvasSize;

	return (
		<div
			ref={overlayRef}
			className="pointer-events-auto absolute inset-0 touch-none"
			onPointerDown={onPointerDown}
			onPointerMove={onPointerMove}
			onPointerUp={onPointerUp}
		>
			<GuideLines
				guides={activeGuides}
				displaySize={displaySize}
				canvasWidth={canvasWidth}
				canvasHeight={canvasHeight}
			/>
			<SelectionOverlay
				displaySize={displaySize}
				onScaleStart={onScaleStart}
				onResizeStart={onResizeStart}
				isTransforming={isTransforming}
			/>
		</div>
	);
}
