import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workflow-editor-ui-composition-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The editor shell places individual parts in its toolbar, start, canvas and end regions. Add the workspace disclosure, the palette and the application note as the complete demo does. All of the controls share one store and one mounted
                root.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class WorkflowEditorUiCompositionDoc {
    code = {
        typescript: `import { DiagramCanvasUI, DiagramCommandGroupUI, DiagramEditorUI, DiagramSidebarUI, DiagramToolsUI, DiagramZoomControlsUI } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-editor-ui>
        <div diagramEditorToolbar>
            <p-diagram-tools-ui />
            <p-diagram-zoom-controls-ui />
            <p-diagram-command-group-ui label="Edit history" [commandIds]="['undo', 'redo']" />
            <!-- Application actions and secondary controls -->
        </div>
        <p-diagram-sidebar-ui diagramEditorStart title="Shapes" [collapsible]="true">
            <!-- Palette root and palette parts -->
        </p-diagram-sidebar-ui>
        <p-diagram-canvas-ui>
            <p-diagram-viewport label="Workflow editor" style="height: 24rem">
                <!-- Optional viewport overlays -->
            </p-diagram-viewport>
        </p-diagram-canvas-ui>
        <p-diagram-sidebar-ui diagramEditorEnd title="Inspector" [collapsible]="true">
            <!-- Inspector sections and application review note -->
        </p-diagram-sidebar-ui>
    </p-diagram-editor-ui>
</p-diagram-root>`
    };
}
