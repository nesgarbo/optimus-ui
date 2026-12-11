import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-tasks-task-data-define-a-task-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose a stable ID within a project and use <i>&#123; projectId, taskId &#125;</i> to reference it. A task record can describe a leaf task, a summary, or a milestone. Use a summary to own child tasks and a milestone to mark a point in
                time. Set leaf-level fields such as duration, work, and scheduling mode as needed.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Pass task inputs to <i>createGanttModel</i> with the relevant projects and parent records. The canonical model contains stable authored order and resolved defaults.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksTaskDataDefineATaskDoc {
    readonly code1: Code = {
        typescript: `import type { GanttTaskInput } from '@openng/optimus-ui/gantt';

const build: GanttTaskInput = {
    id: 'build',
    parentId: 'release',
    name: 'Build services',
    duration: { value: 2, unit: 'day', basis: 'working' }
};`
    };
}
