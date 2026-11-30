import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-attributes-state-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Attribute</th>
                            <th>Surface</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>data-selected</i></td>
                            <td><i>p-diagram-node</i></td>
                            <td><i>'true'</i> or <i>'false'</i>: the selected state of the node. Match <i>='true'</i> when you style the selection.</td>
                        </tr>
                        <tr>
                            <td><i>data-diagram-unavailable</i></td>
                            <td>The placeholder of unavailable node content</td>
                            <td>The runtime could not resolve the required content.</td>
                        </tr>
                        <tr>
                            <td><i>data-connection-preview</i></td>
                            <td>The connection preview SVG</td>
                            <td>A connection in progress.</td>
                        </tr>
                        <tr>
                            <td><i>data-valid</i></td>
                            <td>The connection preview</td>
                            <td>Whether the preview has no current connection diagnostics.</td>
                        </tr>
                        <tr>
                            <td><i>data-diagram-handle</i>, <i>data-handle-id</i>, <i>data-transform-kind</i></td>
                            <td>The resize and rotation handles</td>
                            <td>The identity of the handle and the kind of the transform.</td>
                        </tr>
                        <tr>
                            <td><i>data-connection-handle</i>, <i>data-connection-kind</i></td>
                            <td>The connector handles</td>
                            <td>The identity of the handle and the kind of the edit.</td>
                        </tr>
                        <tr>
                            <td><i>data-connection-port</i>, <i>data-connection-node</i></td>
                            <td>The live port controls</td>
                            <td>The port and the node that owns it.</td>
                        </tr>
                        <tr>
                            <td><i>data-diagram-interactive</i></td>
                            <td>Content the application owns</td>
                            <td>Keeps the native or application input ownership instead of the graph gestures.</td>
                        </tr>
                        <tr>
                            <td><i>data-linked</i>, <i>data-link-page</i></td>
                            <td>A node with a page link</td>
                            <td>The node links to another page, and the ID of that page.</td>
                        </tr>
                        <tr>
                            <td><i>data-pool</i>, <i>data-lane</i></td>
                            <td>Pool and lane nodes</td>
                            <td>The node is a pool or a lane.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The canvas aids also write <i>data-diagram-guide</i> on the snap guides, <i>data-drawing-preview</i> on drawing paths and <i>data-swimlane-preview</i> on the previews of swimlanes. Connector handles add <i>data-axis</i> where it
                applies and <i>data-compact</i> for compact targets. Use them for scoped presentation and keep the runtime positions and hit areas intact.
            </p>
            <p>
                The connector selection uses the <i>p-diagram-connector-selected</i> class and not the <i>data-selected</i> attribute of nodes, and keyboard focus uses <i>:focus-visible</i>. Every part of the library also writes
                <i>data-scope="diagram"</i> (editor parts: <i>data-scope="diagramui"</i>) and a <i>data-part</i> that names the part: <i>root</i>, <i>viewport</i>, <i>inspector</i>, <i>user-handle</i>, <i>context-menu</i> and <i>tooltip</i> for the
                runtime parts, and for example <i>editor</i>, <i>sidebar</i>, <i>canvas</i>, <i>toolbar</i>, <i>palette</i>, <i>persistence</i> and <i>output</i> for the editor parts. The editor shell exposes its <i>data-density</i> and <i>dir</i>.
                Use <a routerLink="/diagram" fragment="theming-geometry-and-state" class="doc-link">Theming</a> for the color precedence and the limits of geometry.
            </p>
            <p>Attributes identify surfaces and state; they do not authorize edits. Commands and editors still check the policy.</p>
        </app-docsectiontext>
    `
})
export class DataAttributesStateDoc {}
