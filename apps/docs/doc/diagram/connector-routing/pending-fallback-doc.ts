import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connector-routing-pending-fallback-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The examples report <i>root.routingState().pending</i>, the pending route and bridge counts, the <i>routing.status</i> of each scene connector and its first diagnostic. These are current state, not timing or speed measurements.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Route status</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>provisional</i></td>
                            <td>A temporary path awaiting settled avoidance; it may cross obstacles</td>
                        </tr>
                        <tr>
                            <td><i>settled</i></td>
                            <td>The search completed within the constraints of this candidate</td>
                        </tr>
                        <tr>
                            <td><i>fallback</i></td>
                            <td>Unsatisfied clearance or budget; keeps an attachment or anchor based path and its diagnostics</td>
                        </tr>
                        <tr>
                            <td><i>cancelled</i></td>
                            <td>A cancelled portable route request</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Diagnostic codes include <i>blocked</i>, <i>budget</i>, <i>cancelled</i>, <i>provisional</i>, <i>congestion-budget</i> and <i>bus-constraint</i>. A fallback is not proof that the path avoids every obstacle: display its reason and let
                the user change the geometry, the anchors or the search settings, rather than presenting it as a successful detour.
            </p>
            <p>
                The root schedules deferred routing after the render and cancels the obsolete work when the session changes or is torn down. The public engine geometry cache exposes <i>prepareRouting</i>, <i>settleRouting</i> and
                <i>cancelRouting</i> for hosts that own the scheduling. A ticket carries the page ID, the model revision, the geometry revision and a generation, and <i>settleRouting(ticket)</i> returns false for a ticket that no longer matches:
                never apply an old ticket to a new model or geometry generation. Deferred routing is separate from application connection approval and from controlled-store acknowledgement.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectorRoutingPendingFallbackDoc {}
