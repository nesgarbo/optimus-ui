import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-parcel-sorter-customize-and-limits-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Change the sample marks, the gate rules, the bay capacity and the transfer duration in the state file, and keep its route identities consistent with the connector identities of the scene file. Edit the equipment bounds and connector
                endpoints in the scene fixture; the public scene segments stay the only source of route geometry. Customize the content of equipment and parcels through the <i>pDiagramNodeDef</i> templates of the demo and the local styles.
            </p>
            <p>
                This is a finite in-memory illustration. It has no real shipments, physics, collisions, persistence, scheduling or workflow engine, and custom Angular nodes make no export-fidelity claim. Touch behavior and hidden-tab behavior need
                verification in the target environment.
            </p>
        </app-docsectiontext>
    `
})
export class ParcelSorterCustomizeAndLimitsDoc {}
