import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-architecture-compound-anatomy-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Angular part</th>
                            <th>Selector</th>
                            <th>Responsibility</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>GanttRoot</i></td>
                            <td><i>p-gantt-root</i></td>
                            <td>Connects the source and project to inputs, outputs, and actions.</td>
                        </tr>
                        <tr>
                            <td><i>GanttWorkspace</i></td>
                            <td><i>p-gantt-workspace</i></td>
                            <td>Aligns rows and keeps the panes on the same vertical scroll position.</td>
                        </tr>
                        <tr>
                            <td><i>GanttGrid</i></td>
                            <td><i>p-gantt-grid</i></td>
                            <td>Renders task rows and columns with treegrid navigation.</td>
                        </tr>
                        <tr>
                            <td><i>GanttTimeline</i></td>
                            <td><i>p-gantt-timeline</i></td>
                            <td>Draws bars, milestones, and links on a day, week, or month scale.</td>
                        </tr>
                        <tr>
                            <td><i>GanttToolbar</i></td>
                            <td><i>p-gantt-toolbar</i></td>
                            <td>Hosts controls for the current plan.</td>
                        </tr>
                        <tr>
                            <td><i>GanttEditor</i></td>
                            <td><i>p-gantt-editor</i></td>
                            <td>Owns the active task draft and its validation messages.</td>
                        </tr>
                        <tr>
                            <td><i>GanttDiagnostics</i></td>
                            <td><i>p-gantt-diagnostics</i></td>
                            <td>Displays plan diagnostics and helps locate affected tasks.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The module also exports the assignment and resource panel and the workload histogram. See <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a> for the data and actions each part provides to
                custom content.
            </p>
            <h3 id="standalone-imports">Standalone Imports</h3>
            <p>For a feature that uses a subset of Gantt, import its standalone parts directly. See <a [routerLink]="'/gantt/reference/tree-shaking'" class="doc-link">Tree shaking</a> for the available entry points.</p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureCompoundAnatomyDoc {}
