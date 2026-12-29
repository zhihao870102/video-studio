import type { Command } from "@/lib/commands";
import type { EditorCore } from "@/core";
import type { TimelineTrack } from "@/types/timeline";
import { applyMagnet } from "@/lib/timeline/magnet";
import { useTimelineStore } from "@/stores/timeline-store";

interface Entry { command: Command; before: TimelineTrack[]; after: TimelineTrack[] }

const MAX_HISTORY = 200;

export class CommandManager {
	private history: Entry[] = [];
	private redoStack: Entry[] = [];

	constructor(private editor: EditorCore) {}

	/** before 可由呼叫端提供：拖曳滑桿時中間狀態已經寫入時間軸，要以拖曳前為準。 */
	execute({ command, before }: { command: Command; before?: TimelineTrack[] }): Command {
		const start = before ?? this.editor.timeline.getTracks();
		command.execute();
		let after = this.editor.timeline.getTracks();
		if (useTimelineStore.getState().rippleEditingEnabled) {
			const packed = applyMagnet({ before: start, after, mediaAssets: this.editor.media.getAssets() });
			if (packed !== after) {
				this.editor.timeline.updateTracks(packed);
				after = packed;
			}
		}
		this.history.push({ command, before: start, after });
		if (this.history.length > MAX_HISTORY) this.history.shift();
		this.redoStack = [];
		return command;
	}

	undo(): void {
		const entry = this.history.pop();
		if (!entry) return;
		entry.command.undo();
		if (this.editor.timeline.getTracks() !== entry.before) this.editor.timeline.updateTracks(entry.before);
		this.dropStaleSelection();
		this.redoStack.push(entry);
	}

	redo(): void {
		const entry = this.redoStack.pop();
		if (!entry) return;
		entry.command.redo();
		if (this.editor.timeline.getTracks() !== entry.after) this.editor.timeline.updateTracks(entry.after);
		this.dropStaleSelection();
		this.history.push(entry);
	}

	canUndo(): boolean { return this.history.length > 0; }
	canRedo(): boolean { return this.redoStack.length > 0; }

	clear(): void {
		this.history = [];
		this.redoStack = [];
	}

	private dropStaleSelection(): void {
		const ids = new Set(this.editor.timeline.getTracks().flatMap((t) => t.elements.map((e) => e.id)));
		const selected = this.editor.selection.getSelectedElements();
		const alive = selected.filter((s) => ids.has(s.elementId));
		if (alive.length !== selected.length) this.editor.selection.setSelectedElements({ elements: alive });
	}
}
