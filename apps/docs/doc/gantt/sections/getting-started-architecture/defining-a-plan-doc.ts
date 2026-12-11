import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-getting-started-architecture-defining-a-plan-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Pass the plan records to <i>createGanttModel</i>. The release below has three tasks under one summary and ends at a launch milestone.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>What it defines</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>id</i></td>
                            <td>The optional ID for the whole plan.</td>
                        </tr>
                        <tr>
                            <td><i>projects</i></td>
                            <td>Each project has an <i>id</i> and a display <i>name</i>. For a forward-scheduled project, <i>anchor</i> sets the earliest start. <i>zone</i> sets the project's time zone.</td>
                        </tr>
                        <tr>
                            <td><i>tasks</i></td>
                            <td>
                                Each task has a <i>name</i> and can have an <i>id</i> for links and commands. Set <i>parentId</i> to the ID of a task with <i>kind: 'summary'</i>. Give regular tasks a <i>duration</i> with a <i>value</i> and
                                <i>unit</i>. A task with <i>kind: 'milestone'</i> has zero duration.
                            </td>
                        </tr>
                        <tr>
                            <td><i>dependencies</i></td>
                            <td><i>from</i> and <i>to</i> each identify a task by <i>projectId</i> and <i>taskId</i>. <i>type: 'FS'</i> means finish-to-start. <i>lag</i> sets the offset between those points.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                See <i>GanttModelInput</i>, <i>GanttProjectInput</i>, <i>GanttTaskInput</i>, and <i>GanttDependencyRecord</i> in the <a [routerLink]="'/gantt/reference/api'" fragment="generated-declarations" class="doc-link">API reference</a> for the
                full types.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedArchitectureDefiningAPlanDoc {
    readonly code1: Code = {
        typescript: `import { createGanttModel } from '@openng/optimus-ui/gantt';

const result = createGanttModel({
    id: 'release-plan',
    projects: [{ id: 'release', name: 'Product release', anchor: '2026-11-16T08:00:00Z', zone: 'UTC' }],
    tasks: [
        { id: 'delivery', name: 'Product release', kind: 'summary' },
        // Gantt uses the only project's ID when tasks omit projectId.
        { id: 'build', parentId: 'delivery', name: 'Build', duration: { value: 2, unit: 'day' } },
        { id: 'review', parentId: 'delivery', name: 'Review', duration: { value: 4, unit: 'hour' } },
        { id: 'notes', parentId: 'delivery', name: 'Release notes', duration: { value: 6, unit: 'hour' } },
        { id: 'launch', parentId: 'delivery', name: 'Launch', kind: 'milestone', duration: { value: 0, unit: 'hour' } }
    ],
    dependencies: [
        {
            id: 'build-review',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'build' },
            to: { projectId: 'release', taskId: 'review' },
            type: 'FS',
            // Review can start one working hour after Build finishes.
            lag: { kind: 'duration', value: { value: 1, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        },
        {
            id: 'review-launch',
            projectId: 'release',
            from: { projectId: 'release', taskId: 'review' },
            to: { projectId: 'release', taskId: 'launch' },
            type: 'FS',
            lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
        }
    ]
});

if (!result.ok) throw new Error(result.diagnostics.map((item) => item.message).join('\\n'));

const model = result.value;`
    };
}
