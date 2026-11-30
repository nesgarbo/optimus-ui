import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-projection-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                There is no generic catch-all slot. The regions of the shell are the attributes <i>diagramEditorToolbar</i>, <i>diagramEditorUtilities</i>, <i>diagramEditorStatus</i>, <i>diagramEditorStart</i>, <i>diagramEditorCanvas</i> and
                <i>diagramEditorEnd</i>, and each one also matches its usual part (<i>p-diagram-toolbar-ui</i>, <i>p-diagram-persistence-ui</i> and <i>p-diagram-output-ui</i>, <i>p-diagram-workspace-ui</i> and <i>p-diagram-status-ui</i>,
                <i>p-diagram-palette-ui</i>, <i>p-diagram-canvas-ui</i>, <i>p-diagram-inspector-ui</i>). Use one intended owner for each region.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th>Projection</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramSidebarUI</i></td>
                            <td><i>[diagramSidebarActions]</i> goes to its heading, the other content goes to its body. A collapsed body is hidden, not destroyed.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramNodeContentUI</i></td>
                            <td><i>[diagramNodeHeader]</i>, <i>[diagramNodeBody]</i> and <i>[diagramNodeFooter]</i>. Unmarked content also enters the body.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramCanvasUI</i></td>
                            <td>Its content, before the caption.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramToolbarUI</i></td>
                            <td>Projected controls are appended.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramInspectorUI</i></td>
                            <td>Projected content is appended after the generic controls and the status. To replace the generic controls, compose the independent sections.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramPaletteUI</i></td>
                            <td>The definitions <i>pDiagramPaletteItemDef</i>, <i>pDiagramPaletteEmptyDef</i> and <i>pDiagramPaletteStatusDef</i>, with their real contexts, and other content, which enters the palette body.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The workspace, pages, layers and explorer parts expose no slot to replace a field: their management dialogs, query and paging, and local draft state stay in the part and its model. Independent sections need their own empty and status
                presentation. The <i>inspector</i> reference of a section is the shared selection model, and the feedback, the pending reconciliation and the command results are not saved node data. Zoom and Fit of <i>DiagramOverviewUI</i> use
                <i>toolbar.state(id)</i> for the availability and the reason, and the execution checks the current command state again.
            </p>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsProjectionDoc {}
