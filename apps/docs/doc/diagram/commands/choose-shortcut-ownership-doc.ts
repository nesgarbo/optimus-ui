import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-commands-choose-shortcut-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Configuration</th>
                            <th>Effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Definition <i>shortcut</i> with no mapping override</td>
                            <td>Takes precedence over a matching built-in registry mapping.</td>
                        </tr>
                        <tr>
                            <td>Root <i>commandShortcuts</i> / registry <i>configureShortcuts</i></td>
                            <td>Replaces the whole registry mapping, rather than adding a few keys. An empty list disables registry authoring shortcuts.</td>
                        </tr>
                        <tr>
                            <td>Explicit legacy <i>editingOptions.shortcuts</i>, with no registry override</td>
                            <td>Uses direct edit-action semantics and takes precedence over registry shortcuts.</td>
                        </tr>
                        <tr>
                            <td>Both omitted</td>
                            <td>Uses shared built-in mappings and definition shortcuts.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Default mappings include Delete/Backspace, Command/Ctrl+D for Duplicate, Command/Ctrl+Z for Undo, Command/Ctrl+Shift+Z or Y for Redo, and Alt+R for Rotate. Replacing a built-in definition such as Delete also affects its registry
                shortcut. Canvas navigation keys are separately handled; clearing authoring shortcuts does not disable every canvas key.
            </p>
            <p>
                Native fields and composing input retain their keyboard events. Focus the canvas to invoke the example's Alt+M; native selects/numeric fields keep their own keys. Reset creates a new model/session, restores the move distance and host
                rule, and removes the previous root's registrations.
            </p>
        </app-docsectiontext>
    `
})
export class CommandsChooseShortcutOwnershipDoc {}
