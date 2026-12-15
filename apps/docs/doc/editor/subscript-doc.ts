import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarSubscriptUI } from '@/components/editor';

@Component({
    selector: 'subscript-doc',
    standalone: true,
    imports: [EditorModule, ToolbarSubscriptUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>commands.subscript()</i> toggles subscript on the current selection and <i>state.subscript</i> reflects it. Subscript and superscript exclude each other, so applying one clears the other.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Subscript example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <subscript-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Type here..." />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class SubscriptDoc {
    readonly value = signal<string | undefined>(undefined);
}
