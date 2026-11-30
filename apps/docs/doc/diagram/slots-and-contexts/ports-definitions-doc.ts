import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-slots-and-contexts-ports-definitions-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>*pDiagramNodePortsDef</i> has the same optional type matching and registration lifetime as <i>pDiagramNodeDef</i>. It resolves independently of the node body template or the registered component. A matching definition replaces the
                native decorative dots, and it renders once per detailed node beside the clipped body, within the same transformed host and node context. Nodes that are drawn in an overview batch do not mount the slot.
            </p>
            <p>
                <i>DiagramNodePortsSlotProps</i> extends <i>DiagramNodeSlotProps</i> with the readonly <i>ports</i>. Each <i>DiagramNodePortView</i> has an <i>id</i> and a readonly node-local <i>position</i>. The positions come from the configured
                layout before any DOM anchor override, and their origin is <i>(0, 0)</i> before <i>geometry.transform</i>, without another <i>localBounds</i> offset. <i>DiagramNodePortsTemplateContext</i> adds the <i>$implicit</i> and
                <i>context</i> aliases.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A <i>pDiagramPort</i> in this region measures its anchor and owns its connection interaction, and it replaces the built-in control of the endpoint. Outside the region the directive only measures an anchor. The region bypasses the
                clipping of the body shape, while the clipping of the viewport and of ancestor containers still applies, and its content does not expand the intrinsic body size or the bounds of Fit. See
                <a routerLink="/diagram" fragment="ports-usage" class="doc-link">Ports</a> for styling, acquisition, disabled controls and keyboard behavior.
            </p>
        </app-docsectiontext>
    `
})
export class SlotsAndContextsPortsDefinitionsDoc {
    code = {
        html: `<ng-container *pDiagramNodePortsDef="'task'; let ports = ports">
    @for (port of ports; track port.id) {
        <button type="button" [pDiagramPort]="port.id" [style.left.px]="port.position.x" [style.top.px]="port.position.y" style="position: absolute; transform: translate(-50%, -50%)" [attr.aria-label]="'Connect ' + port.id"></button>
    }
</ng-container>`
    };
}
