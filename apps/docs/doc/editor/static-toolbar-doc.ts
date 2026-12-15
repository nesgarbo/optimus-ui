import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ToolbarBoldUI, ToolbarItalicUI, ToolbarStrikethroughUI, ToolbarUnderlineUI } from '@/components/editor';

@Component({
    selector: 'static-toolbar-doc',
    standalone: true,
    imports: [EditorModule, ToolbarBoldUI, ToolbarItalicUI, ToolbarUnderlineUI, ToolbarStrikethroughUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>p-editor-toolbar</i> is a persistent <i>role="toolbar"</i> surface above the content. The widget inside reads <i>commands</i> and <i>state</i> from the <i>pEditorToolbarDef</i> slot template, or from <i>EDITOR_CONTEXT</i> when it
                is a projected component.
            </p>
            <p>The toolbar publishes its height on the root as <i>--p-editor-toolbar-height</i>, so the navigator and the block controls offset themselves without coupling to source order.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="value" ariaLabel="Comment example">
                <p-editor-toolbar>
                    <ng-template pEditorToolbarDef let-commands="commands" let-state="state">
                        <div class="flex items-center gap-1 p-2">
                            <button type="button" class="p-editor-ui-button" [attr.aria-pressed]="state.bold" (click)="commands.bold()">B</button>
                            <button type="button" class="p-editor-ui-button" [attr.aria-pressed]="state.italic" (click)="commands.italic()">I</button>
                            <button type="button" class="p-editor-ui-button" [attr.aria-pressed]="state.underline" (click)="commands.underline()">U</button>
                        </div>
                    </ng-template>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Write a comment..." />
            </p-editor-root>
        </div>
        <app-docsectiontext>
            <p>A projected component works the same way, and is the shape to reach for when the widget needs its own class.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="second" ariaLabel="Comment with widgets example">
                <p-editor-toolbar>
                    <div class="p-editor-ui-toolbar">
                        <bold-ui />
                        <italic-ui />
                        <underline-ui />
                        <strikethrough-ui />
                    </div>
                </p-editor-toolbar>
                <p-editor-content height="12rem" placeholder="Type here..." />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class StaticToolbarDoc {
    readonly value = signal<string | undefined>(undefined);

    readonly second = signal<string | undefined>(undefined);
}
