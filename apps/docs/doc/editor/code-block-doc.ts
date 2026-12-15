import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarCodeBlockUI } from '@/components/editor';

@Component({
    selector: 'code-block-doc',
    standalone: true,
    imports: [EditorModule, ToolbarCodeBlockUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>commands.codeBlock()</i> turns the current block into a fenced code block and back, with <i>state.codeBlock</i> as its pressed state. Inline marks are stripped inside it, and typing three backticks with markdown enabled does the
                same thing.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Code block example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <code-block-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Type here..." />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class CodeBlockDoc {
    readonly value = signal<string | undefined>('<p>Select this line and turn it into a code block.</p>');
}
