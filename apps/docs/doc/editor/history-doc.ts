import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarRedoUI, ToolbarUndoUI } from '@/components/editor';

@Component({
    selector: 'history-doc',
    standalone: true,
    imports: [EditorModule, ToolbarUndoUI, ToolbarRedoUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                History is on by default. <i>commands.undo()</i> and <i>commands.redo()</i> step through it, and <i>state.canUndo</i> and <i>state.canRedo</i> say whether a step is available, which is what a toolbar binds its disabled state to.
                <i>Ctrl/Cmd + Z</i> and <i>Ctrl/Cmd + Shift + Z</i> (or <i>Ctrl + Y</i>) work without any wiring.
            </p>
            <p>Values written in from the outside are applied without adding a history entry, so an external update cannot be undone into a state the application never had.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="History example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <undo-ui />
                        <redo-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class HistoryDoc {
    readonly value = signal<string | undefined>(undefined);
}
