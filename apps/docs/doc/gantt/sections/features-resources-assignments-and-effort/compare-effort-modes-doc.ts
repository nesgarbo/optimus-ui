import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-resources-assignments-and-effort-compare-effort-modes-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Task effort mode</th>
                            <th>Quantity retained when the other quantities change</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>fixed-duration</i></td>
                            <td>Scheduled working duration</td>
                        </tr>
                        <tr>
                            <td><i>fixed-work</i></td>
                            <td>Work</td>
                        </tr>
                        <tr>
                            <td><i>fixed-units</i></td>
                            <td>Assignment units</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Editing the retained quantity directly redefines it. Avoid sending inconsistent duration, work, and units together. Assignment contours can specify dated units or work periods. For example, an assignment at <i>'0.5'</i> units
                represents half a unit during its applicable intervals.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Create a work assignment for this task, then edit its units while keeping task work fixed. Compare the planned duration and the accepted assignment periods before and after. The task's calendar and participation rules still govern how
                the effort fits in time.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesResourcesAssignmentsAndEffortCompareEffortModesDoc {
    readonly code1: Code = {
        typescript: `import type { GanttTaskInput } from '@openng/optimus-ui/gantt';

const fixedEffort: GanttTaskInput = {
    id: 'site-inspection',
    name: 'Inspect the site',
    effortMode: 'fixed-work',
    work: { value: 8, unit: 'hour' }
};`
    };
}
