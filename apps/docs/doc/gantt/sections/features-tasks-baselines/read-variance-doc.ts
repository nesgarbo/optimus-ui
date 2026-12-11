import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-tasks-baselines-read-variance-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Pass the <a [routerLink]="'/gantt/reference/api'" fragment="context-actions-and-handles" class="doc-link">Store snapshot</a> and baseline ID to
                <a [routerLink]="'/gantt/reference/api'" fragment="entries" class="doc-link"><i>queryGanttVariance</i></a
                >. The query subtracts the baseline value from the current value. For finish variance, a positive number means the task finishes later, a negative number means it finishes earlier, and zero means the dates match. Check the task's
                status before reading its differences. If either schedule lacks a value, the corresponding difference may be absent.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksBaselinesReadVarianceDoc {}
