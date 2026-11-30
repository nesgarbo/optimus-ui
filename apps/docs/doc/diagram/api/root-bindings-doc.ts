import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-root-bindings-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramRoot</i> requires <i>pageId: string</i> and exactly one source. <i>[value]</i> accepts <i>DiagramModel | undefined</i> and creates a root-owned managed store. <i>[store]</i> accepts <i>DiagramStore | undefined</i> and
                borrows the supplied store. <i>undefined</i> means absent. <i>null</i>, both sources and neither source produce an Error that goes to the <i>ErrorHandler</i>.
            </p>
            <p>
                <i>root.store</i> and <i>DIAGRAM_CONTEXT.store</i> are <i>Signal&lt;DiagramStore&gt;</i>. A bound initial source is available synchronously during the initialization of descendants. <i>exportAs: 'pDiagramRoot'</i> and a
                <i>viewChild</i> of a parent expose that same store, and reading it before the inputs are initialized throws.
            </p>
            <p>
                A new <i>[value]</i> reference loads a fresh store and session with revision zero, an empty history and a clean save baseline, even for equal content. The same reference preserves edits and history. There is no
                <i>valueChange</i> output, and a reload emits no <i>commit</i>. The root validates a candidate and the requested page before it cancels anything, and an invalid update goes through the <i>ErrorHandler</i> and keeps the last valid
                source, session, history and gesture. A later valid tuple recovers. A root rejects its own current or retired store as a supplied source: <i>[store]</i> requires an instance that the caller owns. Owned-to-owned and owned-to-borrowed
                transitions dispose the retired owned store after its consumers detach, borrowed stores are never disposed, and a page-only change preserves the identity of the store and its history.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input or output</th>
                            <th>Kind</th>
                            <th>Initial value</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>value</i>, <i>store</i></td>
                            <td>Inputs</td>
                            <td><i>undefined</i>; supply exactly one.</td>
                        </tr>
                        <tr>
                            <td><i>pageId</i></td>
                            <td>Required input</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>text</i></td>
                            <td>Input</td>
                            <td><i>&#123;&#125;</i>; the wording falls back to <i>ENGLISH_DIAGRAM_TEXT</i>.</td>
                        </tr>
                        <tr>
                            <td><i>contentAvailability</i>, <i>symbols</i></td>
                            <td>Inputs</td>
                            <td><i>null</i>.</td>
                        </tr>
                        <tr>
                            <td><i>sceneOptions</i></td>
                            <td>Input</td>
                            <td><i>&#123;&#125;</i>; transient previews belong to the session.</td>
                        </tr>
                        <tr>
                            <td><i>aidOptions</i>, <i>connectionOptions</i>, <i>editingOptions</i>, <i>navigationOptions</i></td>
                            <td>Inputs</td>
                            <td><i>&#123;&#125;</i>; each subsystem normalizes its own options.</td>
                        </tr>
                        <tr>
                            <td><i>commands</i></td>
                            <td>Input</td>
                            <td><i>[]</i>; adds application command definitions.</td>
                        </tr>
                        <tr>
                            <td><i>commandShortcuts</i></td>
                            <td>Input</td>
                            <td><i>undefined</i>, which keeps the registry shortcuts.</td>
                        </tr>
                        <tr>
                            <td><i>showDefaultDiagnostics</i></td>
                            <td>Input</td>
                            <td><i>true</i>.</td>
                        </tr>
                        <tr>
                            <td><i>connectionType</i></td>
                            <td>Model</td>
                            <td><i>'polyline'</i>, with the paired output <i>connectionTypeChange</i>.</td>
                        </tr>
                        <tr>
                            <td><i>commit</i></td>
                            <td>Output</td>
                            <td>A <i>DiagramCommit</i> after an accepted store change.</td>
                        </tr>
                        <tr>
                            <td><i>navigatePage</i></td>
                            <td>Output</td>
                            <td><i>&#123; pageId: string; nodeId?: string &#125;</i>; the host performs the navigation.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Read <i>store()</i>, <i>session()</i>, <i>model()</i>, <i>interaction()</i>, <i>scene()</i>, <i>diagnostics()</i>, <i>readOnly()</i> and <i>routingState()</i> through the root instance; they are signals, not inputs. <i>scene()</i> can
                be <i>null</i> when diagnostics of the geometry prevent a valid scene. <i>measurements</i> is a public service reference, and <i>followLink(id)</i> and <i>setConnectionType(type)</i> are the methods. Set the read-only policy through
                <i>[editingOptions]="&#123; readOnly: true &#125;"</i>. <i>setConnectionType()</i> updates the preference for new connections and the live session together, and neither setting rewrites existing connector records.
            </p>
        </app-docsectiontext>
    `
})
export class ApiRootBindingsDoc {}
