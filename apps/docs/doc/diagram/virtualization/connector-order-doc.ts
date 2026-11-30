import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-virtualization-connector-order-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The <i>edgeLayer</i> policy of the viewport applies to rich parts, to mixed rich and aggregate content and to the overview geometry. <i>'below'</i> is an endpoint-relative order. <i>'above'</i> paints the strokes above the node bodies
                inside each model layer and keeps the model order of the connectors. The viewport rebuilds the aggregate runs when the policy changes, even if the geometry and the visible membership stay the same.
            </p>
            <p>
                The policy does not change the virtualization budgets, the routes or the port hit radius. An offscreen endpoint still contributes the order of its owner under <i>'below'</i>. See the connector creation page for the input and picking
                behavior.
            </p>
        </app-docsectiontext>
    `
})
export class VirtualizationConnectorOrderDoc {}
