import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarUnderlineUI } from '@/components/editor';

@Component({
    selector: 'underline-doc',
    standalone: true,
    imports: [EditorModule, ToolbarUnderlineUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>commands.underline()</i> toggles underline on the current selection, with <i>state.underline</i> as its pressed state and <i>Ctrl/Cmd + U</i> as its shortcut.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Underline example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <underline-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Type here..." />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class UnderlineDoc {
    readonly value = signal<string | undefined>(undefined);
}
