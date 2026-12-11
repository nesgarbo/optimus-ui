import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-architecture-data-model-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A task ID is local to its project. Use a project-qualified reference such as <i>&#123; projectId: 'release', taskId: 'build' &#125;</i> when a link or command needs to identify a task.</p>
            <p>
                The factory fills in document defaults, resolves project and calendar references, and normalizes time quantities. Dependencies, working calendars, and constraints tell the Store when automatic tasks can run. Assignments describe who
                does the work, and baselines record prior plans for comparison. See <a [routerLink]="'/gantt/features/tasks/task-data'" class="doc-link">Task records</a> and
                <a [routerLink]="'/gantt/reference/calendars-quantities'" class="doc-link">Calendars and quantities</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureDataModelDoc {}
