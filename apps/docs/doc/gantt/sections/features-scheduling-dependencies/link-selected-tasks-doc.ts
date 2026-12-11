import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-dependencies-link-selected-tasks-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select tasks in the order they should run, then choose <strong>Link tasks</strong> under <strong>More actions</strong> in the copied toolbar. Gantt links each task to the next one, finish-to-start with no lag, as one transaction. To
                link tasks from your own control, call <i>actions.linkTasks(tasks, event)</i> with the real native event.
            </p>
            <ul>
                <li>Collapsed and filtered tasks are skipped, and new links never start or end at a summary.</li>
                <li>A pair whose tasks are in different projects is skipped.</li>
                <li>A pair that is already linked in the same direction is skipped. The Timeline and the dependency editor refuse that pair too.</li>
                <li>A cycle rejects all the links and reports the plan's diagnostic.</li>
            </ul>
            <p>
                Choose <strong>Unlink tasks</strong>, or call <i>actions.unlinkTasks(tasks)</i> to remove links. With two or more tasks, it removes only the links among them, in either direction and of any type. With one task, it removes all of that
                task's links. Summaries count here, so an imported summary link can be removed. Unlinking has no event of its own. Use the Store's <i>beforeTransaction</i> to reject it.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingDependenciesLinkSelectedTasksDoc {}
