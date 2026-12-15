import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarSuperscriptUI } from '@/components/editor';

@Component({
    selector: 'superscript-doc',
    standalone: true,
    imports: [EditorModule, ToolbarSuperscriptUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>commands.superscript()</i> toggles superscript on the current selection, with <i>state.superscript</i> as its pressed state.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Superscript example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <superscript-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Type here..." />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class SuperscriptDoc {
    readonly value = signal<string | undefined>(undefined);
}
