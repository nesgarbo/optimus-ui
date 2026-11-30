import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-create-connections-choose-connector-paint-order-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramViewport.edgeLayer</i> defaults to <i>'below'</i>. Each connector sits immediately below its highest endpoint body and can cover lower-ranked unrelated nodes. Selecting or dragging an endpoint raises its incident connectors.
                Clearing selection or ending the drag restores the corresponding temporary elevation. Committed front/back commands retain their normal history.
            </p>
            <p>
                Set <i>edgeLayer="above"</i> to paint connector strokes and their decorations above node bodies within each authored model layer. Different viewports under one root can use different policies. Change the binding to update an existing
                viewport, and omit it or pass <i>undefined</i> to restore <i>'below'</i>. Switching policy does not change routes, selection or history.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                In <i>'above'</i>, clicking a visible stroke over a node selects the connector; clicking away from the stroke selects the node. Existing stroke hit tolerance still applies. Ports, handles, captions and interactive template content
                retain their dedicated targeting rules. Higher model layers still cover lower layers.
            </p>
            <p>
                Default connector captions and explicit <i>stacking: 'layer'</i> captions stay above strokes. Explicit <i>stacking: 'owner'</i> captions stay with their connector, before a later connector at the same priority. Node labels keep their
                existing owner/layer behavior. Overlay pool-header labels retain overlay order; body-contained fallback headers stay with the body.
            </p>
        </app-docsectiontext>
    `
})
export class CreateConnectionsChooseConnectorPaintOrderDoc {
    code = {
        html: `<p-diagram-viewport edgeLayer="above" label="Workflow" />`
    };
}
