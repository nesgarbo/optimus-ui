import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarItalicUI } from '@/components/editor';

@Component({
    selector: 'italic-doc',
    standalone: true,
    imports: [EditorModule, ToolbarItalicUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>commands.italic()</i> toggles italic on the current selection, with <i>state.italic</i> as its pressed state and <i>Ctrl/Cmd + I</i> as its shortcut.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Italic example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <italic-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Type here..." />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class ItalicDoc {
    readonly value = signal<string | undefined>(undefined);
}
