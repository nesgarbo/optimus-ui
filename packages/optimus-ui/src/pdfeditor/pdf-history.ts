import { signal } from '@angular/core';
import type { PdfAnnotation } from '@openng/optimus-ui/types/pdfeditor';

/** A state to go back to: what is drawn, the file it is drawn on, and the page that was shown. */
export interface PdfSnapshot {
    annotations: PdfAnnotation[];
    bytes: Uint8Array;
    page: number;
}

/** The most steps the history keeps. */
export const HISTORY_LIMIT = 50;
/** The most bytes of different files the history keeps. Each page operation keeps a whole file, and a big one adds up fast. */
export const HISTORY_BYTES = 96 * 1024 * 1024;

/**
 * The undo and redo stacks of the editor.
 *
 * Snapshots of one file share its bytes, so a file counts once however many steps point at it.
 */
export class PdfHistory {
    private undoStack: PdfSnapshot[] = [];
    private redoStack: PdfSnapshot[] = [];

    /** `true` when there is something to undo. */
    readonly canUndo = signal(false);
    /** `true` when there is something to redo. */
    readonly canRedo = signal(false);

    constructor(
        private readonly limit = HISTORY_LIMIT,
        private readonly byteCap = HISTORY_BYTES
    ) {}

    /** Records the state before a change. A change made after an undo ends the redo. */
    remember(snapshot: PdfSnapshot): void {
        this.undoStack.push(snapshot);

        if (this.undoStack.length > this.limit) this.undoStack.shift();

        while (this.undoStack.length > 1 && this.bytes() > this.byteCap) this.undoStack.shift();

        this.redoStack = [];
        this.sync();
    }

    /** Takes back the last record, because the change it stood for failed. */
    discard(): void {
        this.undoStack.pop();
        this.sync();
    }

    /** The state to go back to, given the state now, or `null` when there is none. */
    undo(now: PdfSnapshot): PdfSnapshot | null {
        const snapshot = this.undoStack.pop();

        if (!snapshot) return null;

        this.redoStack.push(now);
        this.sync();

        return snapshot;
    }

    /** The state to go forward to, given the state now, or `null` when there is none. */
    redo(now: PdfSnapshot): PdfSnapshot | null {
        const snapshot = this.redoStack.pop();

        if (!snapshot) return null;

        this.undoStack.push(now);
        this.sync();

        return snapshot;
    }

    /** Forgets every step. */
    clear(): void {
        this.undoStack = [];
        this.redoStack = [];
        this.sync();
    }

    /** Bytes held by the undo steps, each distinct file once. */
    bytes(): number {
        let total = 0;

        for (const buffer of new Set(this.undoStack.map((s) => s.bytes))) total += buffer.byteLength;

        return total;
    }

    private sync(): void {
        this.canUndo.set(this.undoStack.length > 0);
        this.canRedo.set(this.redoStack.length > 0);
    }
}
