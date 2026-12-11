import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-performance-performance-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="virtualization">Virtualization</h3>
            <p>Row, column, and time-cell virtualization bound mounted content independently. Explicit valid dimensions and overscan remain exact.</p>
            <h3 id="practical-limits">Practical Limits</h3>
            <p>
                The <a [routerLink]="'/gantt/examples/accessible-large-plan'" class="doc-link">large-plan example</a> contains 1,000, 10,000, and 50,000 task profiles. Each retains five years, six-level groups, 10% summaries, 5% leaf milestones, 10%
                manual tasks, 10% authored splits, and three baselines. Those task counts describe the data and do not promise a latency or memory result.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferencePerformancePerformanceDoc {}
