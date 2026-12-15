import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarTextAlignUI } from '@/components/editor';

@Component({
    selector: 'text-align-doc',
    standalone: true,
    imports: [EditorModule, ToolbarTextAlignUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>commands.textAlign(alignment)</i> sets the alignment of every block the selection touches - <i>left</i>, <i>center</i>, <i>right</i> or <i>justify</i> - and setting the one already in force clears it. <i>state.textAlign</i> carries
                the active value, or <i>null</i> when the selection mixes several.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Text align example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <text-align-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Type here..." />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class TextAlignDoc {
    readonly value = signal<string | undefined>(undefined);
}
