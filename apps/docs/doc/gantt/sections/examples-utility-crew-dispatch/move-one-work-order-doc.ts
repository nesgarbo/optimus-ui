import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-utility-crew-dispatch-move-one-work-order-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                With <strong>WO-101 Replace hydrant valve</strong> selected, open <strong>Edit assignment</strong>. Choose <strong>Hills crew · closed</strong> and select <strong>Reassign crew</strong>. Hills crew is in training. The move is rejected
                and the work order stays with North crew.
            </p>
            <p>
                Choose <strong>River crew</strong> in the same editor and select <strong>Reassign crew</strong>. North crew goes to <strong>6 h used of 6 h available</strong>, and River crew goes from
                <strong>2 h to 6 h used of 8 h available</strong>. The work order keeps its time and vehicle. <strong>Undo</strong> restores the original crew and load.
            </p>
            <p>
                Open <strong>Assignment details</strong> to inspect work and contours in the resource editor. WO-102 books four hours with a work contour. WO-103 uses half a unit for four hours, contributing two hours of demand. Choose
                <strong>Wed 25 Nov · holiday</strong> to see zero available hours for all three crews.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesUtilityCrewDispatchMoveOneWorkOrderDoc {}
