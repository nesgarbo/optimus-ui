import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connector-paths-use-the-correct-coordinate-space-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Saved <i>waypoints</i>, Bézier <i>controls</i> and free-point endpoints use the connector parent's local coordinates. Without <i>parentId</i>, those coordinates are page world coordinates, as in these examples. Node and port endpoints
                reference identities; the scene resolves their transformed locations. Body endpoints dock on the node boundary; named ports stay at their resolved port anchors.
            </p>
            <p>
                Connection handles expose world points. <i>connections.handleCommand(handleId, worldPoint)</i> converts a world edit into saved local geometry. Keep screen coordinates separate: viewport input is measured in viewport-local CSS pixels.
                <i>beginHandleEdit</i>/<i>updateHandleEdit</i> retain the active logical handle through a preview; <i>executeHandle</i> and <i>removeHandle</i> provide keyboard/custom-control edits through the same connection gateway. Handle IDs are
                transient logical identities, not waypoint indices. Read <i>index</i> and <i>kind</i> from the current descriptor. Moving a node or reconnecting an endpoint retains authored manual geometry and labels. It does not discard bends to
                make a new automatic path.
            </p>
            <p>
                Root <i>connectionType</i> defaults to <i>'polyline'</i> and chooses the next created path; changing it leaves saved connectors unchanged. Use the conversion controls to change an existing record. Reset restores each example's
                original model, history, view and local controls.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectorPathsUseTheCorrectCoordinateSpaceDoc {}
