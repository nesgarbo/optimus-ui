import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-slots-and-contexts-injection-scopes-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token or model</th>
                            <th>Provider and placement</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DIAGRAM_CONTEXT</i></td>
                            <td><i>DiagramRoot</i>. The viewport, the commands, the inspector and the overlay parts belong under that root.</td>
                        </tr>
                        <tr>
                            <td><i>DIAGRAM_NODE_CONTEXT</i></td>
                            <td>A mounted <i>DiagramNode</i>. Component content, <i>pDiagramField</i> and <i>pDiagramPort</i> belong in its node view.</td>
                        </tr>
                        <tr>
                            <td><i>DIAGRAM_INSPECTOR_CONTEXT</i></td>
                            <td>The nearest <i>DiagramInspector</i>: selection signals and command actions.</td>
                        </tr>
                        <tr>
                            <td><i>DIAGRAM_USER_HANDLE_CONTEXT</i></td>
                            <td>The nearest <i>DiagramUserHandle</i>: command, node and position signals, and <i>execute()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DIAGRAM_CONTEXT_MENU_CONTEXT</i></td>
                            <td>The nearest <i>DiagramContextMenu</i>: command signal, <i>execute(id)</i> and <i>close()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DIAGRAM_TOOLTIP_CONTEXT</i></td>
                            <td>The nearest <i>DiagramTooltip</i>: the current text signal.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramMeasurements</i></td>
                            <td>Reached through <i>DIAGRAM_CONTEXT.measurements</i>: the measurement owner of the root.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramToolbarModel</i></td>
                            <td>
                                Provided by <i>DiagramToolbarUI</i>, <i>DiagramViewControlsUI</i> and <i>DiagramQuickActionsUI</i>. The independent tool, path, drawing and zoom controls share it; placed outside a provider they create a model of their
                                own.
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramSelectionInspectorModel</i></td>
                            <td>Provided by <i>DiagramInspectorUI</i>. The inspector sections share it; outside one they create a model of their own.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramPersistenceModel</i></td>
                            <td>Provided by <i>DiagramPersistenceUI</i> or the <i>pDiagramPersistenceHost</i> directive. The actions, the import and the status share one application-owned controller.</td>
                        </tr>
                        <tr>
                            <td><i>DIAGRAM_WORKSPACE_CONTEXT</i></td>
                            <td>Provided by <i>DiagramWorkspaceUI</i> or the <i>diagramWorkspace</i> directive (<i>DiagramWorkspaceHost</i>). The Pages and Layers controls need it.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Providing a second inspector or toolbar model in your own content separates it from the model of the editor part above it, and moving a field outside the mounted node loses the node context. The workspace host is standalone: it is
                part of <i>DiagramUIModule</i>, not of <i>DiagramModule</i>. See <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a> for the ancestor of each part.
            </p>
            <p>
                <i>DiagramContext</i> contains the signals <i>text</i>, <i>contentAvailability</i>, <i>store</i>, <i>model</i>, <i>session</i>, <i>interaction</i>, <i>scene</i>, <i>geometryVersion</i>, <i>wording</i>, <i>symbols</i>,
                <i>diagnostics</i> and <i>readOnly</i>, plus <i>measurements</i> and <i>setConnectionType(type)</i>. Read signals by calling them. The model and the scene are readonly snapshots: use the editors of the session for policy-aware
                changes.
            </p>
        </app-docsectiontext>
    `
})
export class SlotsAndContextsInjectionScopesDoc {}
