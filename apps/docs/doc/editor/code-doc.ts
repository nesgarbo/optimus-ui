import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarCodeUI } from '@/components/editor';

@Component({
    selector: 'code-doc',
    standalone: true,
    imports: [EditorModule, ToolbarCodeUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>commands.code()</i> toggles inline code on the current selection, with <i>state.code</i> as its pressed state. The mark excludes every other inline format, so code spans stay literal.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Inline code example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <code-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Type here..." />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class CodeDoc {
    readonly value = signal<string | undefined>(undefined);
}
