import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-requirements-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramModule</i> exports the runtime root, viewport, node and connector parts, the node definitions, the field and port directives, and the command and overlay parts. It does not include the editor parts.
                <i>DiagramUIModule</i> imports and exports the base editor parts listed below, including the palette, the workspace, the inspector sections and the persistence and output controls. It leaves out the notation roots and inspectors,
                <i>DiagramLayoutSettingsUI</i> and the BPMN XML parts: import those classes individually. You can also import individual parts instead of the whole module. Everything comes from <i>&#64;openng/optimus-ui/diagram</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Authority</th>
                            <th>Required ancestor or provider</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Toolbar, view, overview, explorer, command and action parts</td>
                            <td>A Diagram root that provides <i>DIAGRAM_CONTEXT</i>. The menu and the tooltip also use the overlay owner of that root.</td>
                        </tr>
                        <tr>
                            <td>Individual inspector sections</td>
                            <td>The <i>DiagramSelectionInspectorModel</i> of a <i>DiagramInspectorUI</i>. Outside one they create a model of their own.</td>
                        </tr>
                        <tr>
                            <td>Independent toolbar controls</td>
                            <td>The <i>DiagramToolbarModel</i> of <i>DiagramToolbarUI</i>, <i>DiagramViewControlsUI</i> or <i>DiagramQuickActionsUI</i>. Outside one they create a model of their own.</td>
                        </tr>
                        <tr>
                            <td>Pages and Layers</td>
                            <td><i>DIAGRAM_WORKSPACE_CONTEXT</i>, provided by <i>DiagramWorkspaceUI</i> or by the <i>diagramWorkspace</i> directive.</td>
                        </tr>
                        <tr>
                            <td>Palette</td>
                            <td>A collection, a symbol registry and a <i>DiagramPaletteTarget</i> under the destination root and viewport.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramNodeContentUI</i></td>
                            <td>No provider of its own. A <i>pDiagramField</i> inside it needs the node view of the runtime.</td>
                        </tr>
                        <tr>
                            <td>Shell, sidebar, canvas and status</td>
                            <td>Presentation only. The context comes from the content they host.</td>
                        </tr>
                        <tr>
                            <td>Persistence</td>
                            <td>The required <i>store</i>, <i>controller</i>, <i>loader</i> and <i>saver</i> bindings.</td>
                        </tr>
                        <tr>
                            <td>Notation inspectors</td>
                            <td>The matching notation root under a Diagram root.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Pass an empty <i>hint</i> to <i>DiagramCanvasUI</i> when the guidance is already placed outside the drawing: the caption is then omitted. Every part also accepts a <i>messages</i> input, described under Texts.</p>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsRequirementsDoc {
    code = {
        typescript: `import { DiagramModule, DiagramUIModule } from '@openng/optimus-ui/diagram';`
    };
}
