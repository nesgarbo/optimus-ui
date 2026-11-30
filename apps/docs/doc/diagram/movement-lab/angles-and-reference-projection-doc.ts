import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-movement-lab-angles-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Angles are the unsigned angles from 0 to 180° between two vectors at the selected joint, computed with a clamped dot product. The knee uses hip, knee and ankle and the ankle uses knee, ankle and toe. A degenerate or non-finite vector
                returns Unavailable and never a made-up angle. No joint limit, normative threshold, recovery rating or treatment interpretation is applied.
            </p>
            <p>
                Pinning stores the current frame number of the current recording. The reference angle uses the coordinates of that frame, and the change is the current angle minus the reference in degrees. The dashed reference uses exactly the same
                authored segment contours, projected with <i>createDiagramScene</i> with the same local bounds and world transform matrices as the live nodes. It is projected content inside <i>p-diagram-viewport</i>, so the normal world transform
                keeps it aligned during pan and zoom. It is non-interactive host artwork and never a second rendering canvas or a private DOM geometry adapter.
            </p>
        </app-docsectiontext>
    `
})
export class MovementLabAnglesDoc {}
