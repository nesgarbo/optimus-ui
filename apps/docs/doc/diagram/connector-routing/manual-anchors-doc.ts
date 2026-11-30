import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connector-routing-manual-anchors-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                In the avoidance example above, choose <b>Add manual anchors</b>. The saved connector gains two parent-local waypoints. The router treats their world projections as required anchors and searches between them; it never moves them to
                escape an impossible constraint. Undo removes the authored edit, while the routing switches are preferences outside the model history.
            </p>
            <p>
                An obstacle move changes the saved node, which invalidates the affected derived routes. Dragging an obstacle or editing the path geometry can show a provisional route until the gesture ends. Reset restores the original nodes, the
                empty manual waypoints, the routing preferences and the fitted view.
            </p>
            <p>
                For an entirely application-owned route, provide <i>sceneOptions.routes</i> with a continuous <b>world-space</b> <i>DiagramPath</i> that agrees with the resolved endpoints. That entry takes precedence over the built-in routing and
                rejects manual path edits. <i>connectorKinds</i> can own the kind in the same way. Release those entries before editing a path manually.
            </p>
            <p>Basic path geometry, derived obstacle routing and automatic node layout solve different tasks. Routing leaves the node positions unchanged.</p>
        </app-docsectiontext>
    `
})
export class ConnectorRoutingManualAnchorsDoc {}
