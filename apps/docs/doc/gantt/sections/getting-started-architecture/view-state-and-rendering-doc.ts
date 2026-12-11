import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-architecture-view-state-and-rendering-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The Grid and Timeline share logical task rows and a vertical scroll position. Each pane scrolls horizontally on its own. Changing the timescale, selection, expansion, or projection changes the view and leaves the authored revision
                intact.
            </p>
            <p>
                Row, time, and column virtualization limit what Angular mounts. Scheduling still uses the complete project, so a task can affect its dependents while filtered out or inside a collapsed summary. See
                <a [routerLink]="'/gantt/views/task-workspace'" class="doc-link">Task Workspace</a> and <a [routerLink]="'/gantt/features/performance/virtualization'" class="doc-link">Virtualization</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureViewStateAndRenderingDoc {}
