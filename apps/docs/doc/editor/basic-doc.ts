import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarUI } from '@/components/editor';
import { DEMO_HTML } from './demo-data';

@Component({
    selector: 'basic-doc',
    standalone: true,
    imports: [EditorModule, ToolbarUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Editor is a compound component: <i>p-editor-root</i> owns the document, the commands and the state, and every visible surface is a part the application fills with its own widgets. A minimal editor is the root, a toolbar and the
                content region.
            </p>
            <p>The editor ships no toolbar of its own. <i>toolbar-ui</i> below is an application widget that reads <i>commands</i> and <i>state</i> from the editor context; the docs keep its source next to these demos.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Article body example">
                <p-editor-toolbar>
                    <toolbar-ui />
                </p-editor-toolbar>
                <p-editor-content height="20rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class BasicDoc {
    readonly value = signal<string | undefined>(DEMO_HTML);
}
