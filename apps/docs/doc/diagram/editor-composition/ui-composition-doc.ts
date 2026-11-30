import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-editor-composition-ui-composition-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The shell projects the supplied parts into named regions. It creates no root or workspace provider; import the parts from <i>&#64;openng/optimus-ui/diagram</i>.</p>
            <p>The editor shell arranges the controls you supply. Choose it when its toolbar, utilities, status, start panel, canvas and end panel match your application.</p>
        </app-docsectiontext>
    `
})
export class EditorCompositionUiCompositionDoc {
    code1 = {
        typescript: `import { DiagramEditorUI, DiagramToolbarUI, DiagramCanvasUI, DiagramInspectorUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-editor-ui>
        <p-diagram-toolbar-ui>
            <!-- Application toolbar controls -->
        </p-diagram-toolbar-ui>
        <p-diagram-canvas-ui>
            <p-diagram-viewport label="Workflow editor" style="height: 24rem">
                <!-- Optional viewport overlays -->
            </p-diagram-viewport>
        </p-diagram-canvas-ui>
        <p-diagram-inspector-ui>
            <!-- Optional application inspector content -->
        </p-diagram-inspector-ui>
    </p-diagram-editor-ui>
</p-diagram-root>`
    };
}
