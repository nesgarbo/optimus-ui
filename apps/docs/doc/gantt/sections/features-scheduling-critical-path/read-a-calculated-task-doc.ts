import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-scheduling-critical-path-read-a-calculated-task-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>store.getSnapshot().schedule</i> to read the calculated task result for a project-qualified reference. <i>critical</i> distinguishes <i>driving</i>, <i>constrained</i>, <i>none</i>, and <i>unavailable</i>.
                <i>drivingDependencyIds</i> identifies the relationships that drive the task's bounds. Use the result status and reasons before interpreting absent analysis.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesSchedulingCriticalPathReadACalculatedTaskDoc {
    readonly code1: Code = {
        typescript: `import type { GanttStore, GanttTaskRef } from '@openng/optimus-ui/gantt';

function taskAnalysis(store: GanttStore, ref: GanttTaskRef) {
    return store.getSnapshot().schedule?.tasks.find(({ task }) => task.projectId === ref.projectId && task.taskId === ref.taskId);
}`
    };
}
