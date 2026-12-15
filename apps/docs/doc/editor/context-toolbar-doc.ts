import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ContextToolbarMoreUI, ContextToolbarUI, ToolbarUI } from '@/components/editor';

@Component({
    selector: 'context-toolbar-doc',
    standalone: true,
    imports: [EditorModule, ToolbarUI, ContextToolbarUI, ContextToolbarMoreUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>p-editor-context-toolbar</i> is a floating toolbar anchored to the selection. It opens when text is selected and closes on the first document edit, so it never hovers over text the user is still changing. Add
                <i>p-editor-context-toolbar-more</i> for an overflow panel.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Article body example">
                <p-editor-toolbar>
                    <toolbar-ui />
                </p-editor-toolbar>
                <p-editor-context-toolbar>
                    <context-toolbar-ui />
                    <p-editor-context-toolbar-more>
                        <context-toolbar-more-ui />
                    </p-editor-context-toolbar-more>
                </p-editor-context-toolbar>
                <p-editor-content height="16rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class ContextToolbarDoc {
    readonly value = signal<string | undefined>('<p>Double-click on any word or select some text to see the context toolbar appear.</p>');
}
