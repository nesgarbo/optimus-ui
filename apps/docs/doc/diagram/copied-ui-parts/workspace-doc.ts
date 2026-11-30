import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-workspace-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Class</th>
                            <th>Selector, exportAs</th>
                            <th>Required ancestor or provider</th>
                            <th>Bindings</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramWorkspaceUI</i></td>
                            <td><i>p-diagram-workspace-ui</i> / <i>pDiagramWorkspaceUI</i></td>
                            <td>A <i>p-diagram-root</i>; provides <i>DIAGRAM_WORKSPACE_CONTEXT</i></td>
                            <td><i>activeLayerId</i> <i>string</i>, default <i>''</i>; <i>pageChange</i> output <i>string</i>; <i>layerChange</i> output <i>string</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramWorkspaceHost</i></td>
                            <td><i>[diagramWorkspace]</i> / <i>diagramWorkspace</i></td>
                            <td>A <i>p-diagram-root</i>; provides <i>DIAGRAM_WORKSPACE_CONTEXT</i></td>
                            <td><i>activeLayerId</i> <i>string</i>, default <i>''</i>; <i>pageChange</i> output <i>string</i>; <i>layerChange</i> output <i>string</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramPagesUI</i></td>
                            <td><i>p-diagram-pages-ui</i> / <i>pDiagramPagesUI</i></td>
                            <td><i>DIAGRAM_WORKSPACE_CONTEXT</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLayersUI</i></td>
                            <td><i>p-diagram-layers-ui</i> / <i>pDiagramLayersUI</i></td>
                            <td><i>DIAGRAM_WORKSPACE_CONTEXT</i></td>
                            <td>None.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>DiagramWorkspaceUI</i> composes the page and layer selectors and opens their management dialogs above the canvas. The dialog dismissal returns the focus to the Manage button that opened it, and every saved action uses the shared
                workspace authority and the Undo history. The page and layer selectors do not expose a slot to replace a field.
            </p>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsWorkspaceDoc {}
