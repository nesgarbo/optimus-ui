import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-keyboard-and-input-graph-keys-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>These mappings apply while the graph owns the event, with no command or Alt modifier unless shown. A command shortcut is checked before the graph navigation.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>Enter</i> on the viewport</td>
                            <td>Focus the first graph item when none is focused.</td>
                        </tr>
                        <tr>
                            <td>Arrow keys</td>
                            <td>Navigate spatially among the graph items.</td>
                        </tr>
                        <tr>
                            <td><i>[</i> and <i>]</i></td>
                            <td>Navigate toward the source or the target of a connection.</td>
                        </tr>
                        <tr>
                            <td><i>Space</i></td>
                            <td>Select the focused item; <i>Shift+Space</i> toggles it.</td>
                        </tr>
                        <tr>
                            <td><i>Control+A</i>, <i>Meta+A</i></td>
                            <td>Select the graph nodes and connectors.</td>
                        </tr>
                        <tr>
                            <td><i>C</i></td>
                            <td>Activate the connect tool, unless the diagram is read-only.</td>
                        </tr>
                        <tr>
                            <td><i>Enter</i> in connect mode</td>
                            <td>Activate the focused node as a connection endpoint.</td>
                        </tr>
                        <tr>
                            <td><i>+</i>, <i>=</i>, <i>-</i></td>
                            <td>Multiply or divide the zoom by <i>1.2</i>.</td>
                        </tr>
                        <tr>
                            <td><i>Home</i></td>
                            <td>Fit the graph.</td>
                        </tr>
                        <tr>
                            <td><i>End</i></td>
                            <td>Fit the selection.</td>
                        </tr>
                        <tr>
                            <td><i>PageDown</i>, <i>PageUp</i></td>
                            <td>Pan by <i>80%</i> of the viewport height.</td>
                        </tr>
                        <tr>
                            <td><i>ContextMenu</i>, <i>Shift+F10</i></td>
                            <td>Open a mounted Diagram context menu.</td>
                        </tr>
                        <tr>
                            <td><i>Escape</i></td>
                            <td>Cancel the interaction, clear the graph focus and keep the focus on the viewport.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The navigation defaults to the zoom limits <i>0.1</i> and <i>4</i>. <i>fit(ids?, padding = 32)</i> uses CSS-pixel padding. <i>zoomAt(zoom, anchor?)</i> defaults its anchor to the center of the viewport. <i>scrollBounds</i>, when
                supplied, is a finite positive world rectangle. See <a routerLink="/diagram" fragment="pan-and-zoom-usage" class="doc-link">Pan and zoom</a>.
            </p>
        </app-docsectiontext>
    `
})
export class KeyboardAndInputGraphKeysDoc {}
