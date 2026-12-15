import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { BlockControlsUI, SlashMenuUI } from '@/components/editor';

@Component({
    selector: 'slash-commands-doc',
    standalone: true,
    imports: [EditorModule, BlockControlsUI, SlashMenuUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Mounting <i>p-editor-slash-menu</i> turns the <i>/</i> trigger on. The palette gets <i>filterText</i>, the caret <i>position</i> and an insertion command set covering headings, lists, quotes, code, dividers, tables and the two upload
                flows.
            </p>
            <p>While it is open the editing region becomes an ARIA combobox pointing at the highlighted option, and the arrow keys, Enter and Escape drive the list without moving the caret out of the document.</p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="blocks" mode="block" slashPlaceholder="Type to search" ariaLabel="Slash commands example">
                <p-editor-block-controls>
                    <block-controls-ui />
                </p-editor-block-controls>
                <p-editor-slash-menu>
                    <slash-menu-ui />
                </p-editor-slash-menu>
                <p-editor-content height="16rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class SlashCommandsDoc {
    readonly blocks = signal<string[] | undefined>(['<h2>Block Editor</h2>', '<p>Type / for slash commands.</p>']);
}
