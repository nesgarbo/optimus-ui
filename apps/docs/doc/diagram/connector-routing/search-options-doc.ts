import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connector-routing-search-options-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>All numeric options must be finite and nonnegative. Values use scene (world) units or search costs, not CSS pixels. The budgets are integer counts after normalization.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Routing option</th>
                            <th>Default / behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>enabled</i></td>
                            <td>false; opt in with true</td>
                        </tr>
                        <tr>
                            <td><i>bus</i></td>
                            <td>Omitted; set an options object to enable shared org chart buses</td>
                        </tr>
                        <tr>
                            <td><i>deferred</i></td>
                            <td>Omitted is immediate outside previews; true schedules the provisional work for later settling</td>
                        </tr>
                        <tr>
                            <td><i>clearance</i></td>
                            <td>10; obstacle and terminal clearance</td>
                        </tr>
                        <tr>
                            <td><i>bendCost</i></td>
                            <td>20; bend penalty</td>
                        </tr>
                        <tr>
                            <td><i>crossingCost</i></td>
                            <td>12; occupied-route crossing penalty</td>
                        </tr>
                        <tr>
                            <td><i>separation</i></td>
                            <td>8; crowded-route candidate spacing</td>
                        </tr>
                        <tr>
                            <td><i>bridgeRadius</i></td>
                            <td>5; eligible crossing-bridge radius, zero disables</td>
                        </tr>
                        <tr>
                            <td><i>searchMargin</i></td>
                            <td>100; expansion around the attachment and manual-anchor bounds</td>
                        </tr>
                        <tr>
                            <td><i>maxObstacles</i></td>
                            <td>160; floored and clamped to 1-512</td>
                        </tr>
                        <tr>
                            <td><i>maxStates</i></td>
                            <td>16,000; floored and clamped to 1-100,000</td>
                        </tr>
                        <tr>
                            <td><i>portSides</i></td>
                            <td>Optional port-ID map to left, right, top or bottom in the node-local orientation</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The search region is bounded. A route can fail even when a much longer detour outside the region might exist. Increasing a budget or the region may help a particular graph, but it adds work and it is no guarantee for an arbitrary
                density. The scene router also bounds the manual-anchor and clip input: at most 256 manual anchors and 64 clip points for this derived-routing preparation.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectorRoutingSearchOptionsDoc {}
