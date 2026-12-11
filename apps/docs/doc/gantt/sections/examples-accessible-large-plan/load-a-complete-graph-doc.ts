import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-accessible-large-plan-load-a-complete-graph-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The complete 1,000-task plan loads automatically. To change its size, open <strong>Plan setup</strong>. Select <strong>Plan size</strong> and choose <strong>Reload plan</strong>. Reloading opens a fresh lifetime. Each size retains
                five years, six-level groups, summaries, milestones, manual tasks, authored splits, three baselines, calendars, resources, links, and assignments.
            </p>
            <p>
                Use <strong>Calculation</strong> to open the same plan with the managed Worker default, managed in-process calculation, or an application-owned Store. Changing the mode reloads the selected plan size. To compare the modes on the
                largest eligible plan in this example, choose <strong>Enterprise</strong>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesAccessibleLargePlanLoadACompleteGraphDoc {}
