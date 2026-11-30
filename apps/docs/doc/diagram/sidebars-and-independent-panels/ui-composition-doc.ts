import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-sidebars-and-independent-panels-ui-composition-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Mark a replacement panel with <i>diagramEditorStart</i> or <i>diagramEditorEnd</i>. The shell has no catch-all projection region.</p>
            <p>A sidebar gives your panel a title, an actions region and optional collapse. It owns that layout state; the content inside still uses its original Diagram model. Use it for a palette, review notes or a chosen inspector composition.</p>
        </app-docsectiontext>
    `
})
export class SidebarsAndIndependentPanelsUiCompositionDoc {
    code1 = {
        typescript: `import { DiagramEditorUI, DiagramSidebarUI, DiagramCanvasUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <p-diagram-editor-ui>
        <p-diagram-sidebar-ui diagramEditorStart title="Review notes">
            <button diagramSidebarActions type="button">Add note</button>
            <!-- Application panel content -->
        </p-diagram-sidebar-ui>
        <p-diagram-canvas-ui>
            <!-- Diagram viewport -->
        </p-diagram-canvas-ui>
    </p-diagram-editor-ui>
</p-diagram-root>`
    };
}
