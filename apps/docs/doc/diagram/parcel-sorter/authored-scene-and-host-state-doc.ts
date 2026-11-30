import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-parcel-sorter-authored-scene-and-host-state-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The scene file owns the fixed equipment: the intake, two circular gate plates, three collection trays, the reject pocket and six straight connectors. <i>createDiagramScene</i> supplies the line segments of those connectors, and both
                the transverse rollers and the moving parcels use the same segments. The belts are projected into <i>p-diagram-viewport</i> and share its world transform with the equipment and parcel nodes, so pan and zoom keep everything aligned.
                There is no second renderer.
            </p>
            <p>
                The state file owns the seven sample marks, the locations, the reserved route, the diverter choices, the block flags and the occupancy. One parcel transfers at a time, and a transfer is the movement of one parcel over one fixed
                connector. A bay is checked and reserved when the parcel leaves the junction that feeds it. A blocked or full bay holds the parcel at that junction and pauses the batch.
            </p>
            <p>
                The demo pushes every new presentation into the store with <i>store.synchronize(model, revision, transactionId)</i> on a store created with <i>mode: 'controlled'</i>. Parcel IDs stay stable across progress, clearing and reset, and the
                session keeps its selection and viewport. Controlled synchronization clears the history, so a transfer creates no Undo entries.
            </p>
        </app-docsectiontext>
    `
})
export class ParcelSorterAuthoredSceneAndHostStateDoc {}
