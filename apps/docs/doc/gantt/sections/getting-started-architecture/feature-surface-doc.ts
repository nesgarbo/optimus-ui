import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-architecture-feature-surface-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Need</th>
                            <th>Start here</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Schedule and edit work</td>
                            <td>
                                <a [routerLink]="'/gantt/features/scheduling/task-authoring'" class="doc-link">Task authoring</a>, <a [routerLink]="'/gantt/features/scheduling/dependencies'" class="doc-link">Dependencies and lag</a>, and
                                <a [routerLink]="'/gantt/features/availability/working-calendars'" class="doc-link">Working calendars</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>Inspect staffing and effort</td>
                            <td><a [routerLink]="'/gantt/views/resource-workload'" class="doc-link">Resource views</a> and <a [routerLink]="'/gantt/features/resources/assignments-and-effort'" class="doc-link">Assignments and effort</a>.</td>
                        </tr>
                        <tr>
                            <td>Save reviewed edits</td>
                            <td><a [routerLink]="'/gantt/features/scheduling/controlled-state'" class="doc-link">Store ownership</a> and <a [routerLink]="'/gantt/examples/field-persistence'" class="doc-link">Field persistence</a>.</td>
                        </tr>
                        <tr>
                            <td>Exchange data or publish a report</td>
                            <td>
                                <a [routerLink]="'/gantt/features/data-export/interchange'" class="doc-link">Interchange</a>, <a [routerLink]="'/gantt/features/data-export/visual-output'" class="doc-link">Visual output</a>, and
                                <a [routerLink]="'/gantt/features/data-export/print'" class="doc-link">Print</a>.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureFeatureSurfaceDoc {}
