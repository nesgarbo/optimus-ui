import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-architecture-runtime-model-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Layer</th>
                            <th>What it owns</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>GanttModel</i></td>
                            <td>The authored document with projects, tasks, dependencies, calendars, resources, assignments, and baselines.</td>
                        </tr>
                        <tr>
                            <td>Store</td>
                            <td>The accepted document, schedule calculation, diagnostics, and transaction history.</td>
                        </tr>
                        <tr>
                            <td>Angular root</td>
                            <td>The current project, selection, expansion, view, projection, and editor session.</td>
                        </tr>
                        <tr>
                            <td>Angular parts</td>
                            <td>The Grid, Timeline, and other views of the current plan. Templates and UI widgets supply content inside these parts.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The Store publishes an immutable snapshot containing the authored model and its calculated result. Read scheduled dates and slack from the result. Read manual dates, constraints, and project settings from the model.</p>
            <p>
                Use <a [routerLink]="'/gantt/reference/calendars-quantities'" class="doc-link">Calendars and quantities</a> for completion and assignment units, and
                <a [routerLink]="'/gantt/features/scheduling/dependencies'" class="doc-link">Dependencies and lag</a> for the relationship names accepted by the model.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureRuntimeModelDoc {}
