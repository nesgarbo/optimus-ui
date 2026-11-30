import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-toolbar-and-actions-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Command directives and overlay definitions share root command availability and execution. Custom menu content must retain accessible roles, focusable controls, and dismissal.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
        </app-docsectiontext>
    `
})
export class ToolbarAndActionsUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <button type="button" pDiagramCommand="undo">Undo</button>
    <button type="button" pDiagramCommand="redo">Redo</button>
    <p-diagram-viewport label="Review workflow" style="height: 24rem">
        <p-diagram-user-handle commandId="duplicate">
            <ng-container *pDiagramUserHandleDef="let handle">
                <!-- Application action content -->
            </ng-container>
        </p-diagram-user-handle>
        <p-diagram-context-menu>
            <ng-container *pDiagramContextMenuDef="let menu">
                <!-- Application menu items -->
            </ng-container>
        </p-diagram-context-menu>
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
