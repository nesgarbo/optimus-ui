import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connector-routing-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Obstacle avoidance is opt-in. A saved orthogonal connector keeps its endpoints and its manual waypoints, while the scene derives a route around the visible geometry. The derived path is runtime state: it never replaces the saved
                <i>waypoints</i> array.
            </p>
            <p>
                Read <i>root.routingState()</i> for the pending work. This skeleton assumes an initialized <i>store</i> with the page <i>page</i>. Create the model, import the styles and dispose the store as shown in the first diagram of the
                architecture page.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Scene routing derives the displayed routes from the saved endpoints and the obstacles. Straight, polyline and Bézier connectors keep their own geometry, and so does a connector whose route or kind is supplied by the application
                through <i>sceneOptions.routes</i> or <i>sceneOptions.connectorKinds</i>.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectorRoutingUsageDoc {
    code = {
        typescript: `import { DiagramModule } from '@openng/optimus-ui/diagram';`,
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [sceneOptions]="{ routing: { enabled: true, deferred: true, clearance: 10 } }">
    <!-- Diagram parts -->
</p-diagram-root>`
    };
}
