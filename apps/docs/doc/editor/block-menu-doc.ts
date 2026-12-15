import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { BlockColorSubmenuUI, BlockControlsUI, BlockMenuUI, BlockTurnIntoSubmenuUI } from '@/components/editor';

@Component({
    selector: 'block-menu-doc',
    standalone: true,
    imports: [EditorModule, BlockControlsUI, BlockMenuUI, BlockTurnIntoSubmenuUI, BlockColorSubmenuUI, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                <i>p-editor-block-menu</i> attaches per-block actions to the drag handle: duplicate, copy, turn into and delete. Pair it with <i>p-editor-block-submenu</i> for the nested panels; both halves share one <i>submenu</i>
                controller through the parent context, so opening a key in the menu drives the sibling panel open.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-editor-root [(value)]="blocks" mode="block" placeholder="Type something..." ariaLabel="Block menu example">
                <p-editor-block-controls>
                    <block-controls-ui />
                </p-editor-block-controls>
                <p-editor-block-menu>
                    <block-menu-ui />
                    <p-editor-block-submenu>
                        <ng-template pEditorBlockSubmenuDef let-activeSubmenu="activeSubmenu">
                            @if (activeSubmenu === 'turnInto') {
                                <block-turn-into-submenu-ui />
                            }
                            @if (activeSubmenu === 'color') {
                                <block-color-submenu-ui />
                            }
                        </ng-template>
                    </p-editor-block-submenu>
                </p-editor-block-menu>
                <p-editor-content height="16rem" />
            </p-editor-root>
        </div>
        <app-code></app-code>
    `
})
export class BlockMenuDoc {
    readonly blocks = signal<string[] | undefined>(['<h2>Welcome to the Block Editor</h2>', '<p>Click the drag handle to display the menu.</p>']);
}
