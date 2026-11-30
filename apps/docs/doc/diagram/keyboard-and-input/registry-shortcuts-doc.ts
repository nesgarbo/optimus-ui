import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-keyboard-and-input-registry-shortcuts-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>command</i> means Control or Meta. The matching is case-insensitive and compares the command, Shift and Alt flags exactly.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Shortcut</th>
                            <th>Command</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>Delete</i>, <i>Backspace</i></td>
                            <td>Delete the selection.</td>
                        </tr>
                        <tr>
                            <td><i>command+Z</i></td>
                            <td>Undo.</td>
                        </tr>
                        <tr>
                            <td><i>command+Shift+Z</i>, <i>command+Y</i></td>
                            <td>Redo.</td>
                        </tr>
                        <tr>
                            <td><i>command+D</i></td>
                            <td>Duplicate.</td>
                        </tr>
                        <tr>
                            <td><i>command+]</i>, <i>command+[</i></td>
                            <td>Bring forward, send backward.</td>
                        </tr>
                        <tr>
                            <td><i>command+Shift+]</i>, <i>command+Shift+[</i></td>
                            <td>Bring to front, send to back.</td>
                        </tr>
                        <tr>
                            <td><i>Alt+R</i></td>
                            <td>Rotate <i>15°</i>.</td>
                        </tr>
                        <tr>
                            <td><i>Alt+Arrow</i></td>
                            <td>Move <i>1</i> world unit.</td>
                        </tr>
                        <tr>
                            <td><i>Alt+Shift+Arrow</i></td>
                            <td>Move <i>10</i> world units.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The <i>commandShortcuts</i> input of the root defaults to <i>undefined</i>, which keeps the registry mappings, the shortcuts of the definitions and the built-in nudges. Supplying an array replaces those registry mappings, and
                <i>[]</i> disables them. <i>editingOptions.shortcuts</i> is a separate editor shortcut configuration, so check both when you customize the authoring input. Unavailable commands stay gated by the policy when a shortcut invokes them.
            </p>
            <p>
                Copy, cut and paste use the browser clipboard events of the viewport. Native text fields keep their own clipboard behavior. The asynchronous clipboard controller reports the availability and the pending and failure states, and an
                event does not guarantee the permission to use the system clipboard. See <a routerLink="/diagram" fragment="clipboard-usage" class="doc-link">Clipboard</a>.
            </p>
        </app-docsectiontext>
    `
})
export class KeyboardAndInputRegistryShortcutsDoc {}
