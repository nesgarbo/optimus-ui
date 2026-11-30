import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-overlay-templates-usage-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Keep positioned overlays in the viewport and triggers under the same root. Replacement templates preserve their own names, disabled states and focus behavior.</p>
            <p>This skeleton assumes an initialized <i>store</i> with page <i>page</i>. Use First Diagram for model creation, style imports and store disposal.</p>
            <p>
                Runtime overlay parts own their context and placement. A template replaces their content. Set <i>[defaultPresentation]="false"</i> on <i>DiagramContextMenu</i> or <i>DiagramTooltip</i> when the template also supplies its own surface,
                padding and typography. Structural positioning and interaction behavior remain active. Keep the runtime part around the template so commands, clipping, keyboard dismissal and focus restoration still use the shared root.
            </p>
        </app-docsectiontext>
    `
})
export class OverlayTemplatesUsageDoc {
    code1 = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page">
    <button type="button" pDiagramTooltip="Duplicate the selected step">Help</button>
    <p-diagram-viewport label="Review workflow" style="height: 24rem">
        <p-diagram-user-handle commandId="duplicate">
            <button *pDiagramUserHandleDef="let handle" type="button" [disabled]="!handle.command.available" (click)="handle.execute()">Duplicate</button>
        </p-diagram-user-handle>
        <p-diagram-context-menu>
            <!-- Optional pDiagramContextMenuDef template -->
        </p-diagram-context-menu>
        <p-diagram-tooltip>
            <ng-container *pDiagramTooltipDef="let tooltip">{{ tooltip.text }}</ng-container>
        </p-diagram-tooltip>
    </p-diagram-viewport>
</p-diagram-root>`
    };
}
