import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-connector-paint-order-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Public member</th>
                            <th>Type</th>
                            <th>Default and behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramEdgeLayer</i></td>
                            <td><i>'below' | 'above'</i></td>
                            <td>The shared type of the option.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramViewport.edgeLayer</i></td>
                            <td><i>DiagramEdgeLayer</i></td>
                            <td><i>'below'</i>. A live viewport preference: omitting it or removing the binding restores the default.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramExportOptions.edgeLayer?</i></td>
                            <td><i>DiagramEdgeLayer</i></td>
                            <td>Inherits a rendered source: explicit matching values are accepted and conflicts fail with <i>render-invalid-options</i>. Detached output defaults to <i>'below'</i> and accepts either value.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>'below'</i> is the owner order relative to the endpoints. <i>'above'</i> paints the strokes and the attached decorations above the bodies within each model layer, in the model order of the connectors. Rich parts, aggregate
                rendering and ordinary canvas picking agree. Ports, handles and the default and layer captions keep their higher priority, and owner captions stay with their owner. Different viewports can choose different values for one model, and
                changing the policy does not change the model, the routes, the selection or the history. Output uses the committed order, and policy changes invalidate a pending capture and prepared print. See
                <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ApiConnectorPaintOrderDoc {}
