import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-llms-context-packs-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Task</th>
                            <th>Include</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Install Gantt and open a plan</td>
                            <td><a [routerLink]="'/gantt/getting-started/setup'" class="doc-link">Setup</a> and <a [routerLink]="'/gantt/getting-started/architecture'" fragment="first-gantt-plan" class="doc-link">First Gantt Plan</a>.</td>
                        </tr>
                        <tr>
                            <td>Edit dates or dependencies</td>
                            <td>
                                <a [routerLink]="'/gantt/features/scheduling/task-authoring'" class="doc-link">Task authoring</a>, <a [routerLink]="'/gantt/features/scheduling/dependencies'" class="doc-link">Dependencies and lag</a>, and
                                <a [routerLink]="'/gantt/reference/events'" class="doc-link">Events</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>Own acceptance and saving</td>
                            <td>
                                <a [routerLink]="'/gantt/features/scheduling/controlled-state'" class="doc-link">Controlled view and Store ownership</a> and <a [routerLink]="'/gantt/examples/field-persistence'" class="doc-link">Field persistence</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>Add custom Angular content</td>
                            <td>
                                <a [routerLink]="'/gantt/features/customization/cells-headers'" class="doc-link">Cells and headers</a>, <a [routerLink]="'/gantt/features/customization/taskbar-templates'" class="doc-link">Task bar templates</a>, and
                                <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>Export or print a report</td>
                            <td>
                                <a [routerLink]="'/gantt/features/data-export/visual-output'" class="doc-link">Visual output</a>, <a [routerLink]="'/gantt/features/data-export/print'" class="doc-link">Print</a>, and
                                <a [routerLink]="'/gantt/reference/compatibility'" class="doc-link">Compatibility and format profiles</a>.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedLlmsContextPacksDoc {}
