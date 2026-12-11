import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-toolbar-add-a-copied-toolbar-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Project <i>gantt-toolbar-ui</i> into <i>p-gantt-toolbar</i>. The starting toolbar shows <strong>Undo</strong>, <strong>Redo</strong>, <strong>Add task</strong>, <strong>Edit selected</strong>, and the plan view choices. The widget
                reads the nearest root context.
            </p>
            <p>
                Open <strong>More actions</strong> for the Outline, Clipboard, and Links commands. <strong>Insert task</strong> adds a task above the first selected row and opens the editor. <strong>Indent</strong> and <strong>Outdent</strong> move
                every selected task, and <strong>Outdent</strong> places each one right after its old parent. <strong>Link tasks</strong> chains the selected tasks finish-to-start, and <strong>Unlink tasks</strong> removes their links. Collapsed and
                filtered tasks are skipped. Under <strong>Plan tools</strong>, choose a command to open the dialog on its corresponding tab. The dialog handles moves, progress, rescheduling, baselines, and duplication link settings. The
                <a [routerLink]="'/gantt/features/scheduling/task-authoring'" class="doc-link">task authoring example</a> pairs the toolbar with the task and resource editors.
            </p>
            <h3 id="choose-the-controls">Choose the controls</h3>
            <p>
                Set <i>commandIds</i> to the controls the toolbar renders. Each control has one id: <i>undo</i>, <i>redo</i>, <i>add-task</i>, <i>edit</i>, <i>view</i>, each <strong>More actions</strong> command such as <i>insert-task</i>,
                <i>indent</i> or <i>link-tasks</i>, and each <strong>Plan tools</strong> tab: <i>move-task</i>, <i>set-progress</i>, <i>reschedule</i>, <i>baselines</i> and <i>duplication-links</i>. The list picks controls, and the toolbar keeps its
                own order. A <strong>More actions</strong> group with nothing left is dropped, and <strong>More</strong> disappears when it has no entries. Without <i>commandIds</i>, the toolbar renders every control.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                In a read-only Gantt, the toolbar renders no control that changes the plan. Only the plan view select and <strong>Copy cells</strong> can remain. A control that can't run right now, such as <strong>Edit selected</strong> with nothing
                selected or <strong>Undo</strong> with nothing to undo, stays in place and disabled. Hiding a command keeps its keyboard shortcut. Set <i>[authoringShortcuts]="false"</i> or <i>[historyShortcuts]="false"</i> on the root to turn those
                off. A toolbar built on <i>GanttToolbarModel</i> follows the same rule: while the root is read-only, <i>readOnly()</i> is true and <i>commands()</i> lists only <i>copy-cells</i>.
            </p>
            <h3 id="switch-between-tasks-and-resources">Switch between tasks and resources</h3>
            <p>
                Import <i>GanttModule</i> from <i>&#64;openng/optimus-ui/gantt</i> to use the toolbar and resource panel. Keep <i>&lt;p-gantt-resource-panel&gt;</i> mounted inside the root so it can register before the toolbar requests Resources or
                Assignments. Use <i>[hidden]</i> to switch between the workspace and resource panel, with <i>view</i> initialized as <i>signal&lt;GanttView&gt;('tasks')</i>. The selector reflects the view accepted by the root.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>See <a [routerLink]="'/gantt/views/resource-workload'" class="doc-link">Resource and assignment views</a> for the optional part.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationToolbarAddACopiedToolbarDoc {
    readonly code1: Code = {
        html: `<gantt-toolbar-ui [commandIds]="['undo', 'redo', 'edit', 'view', 'insert-task', 'indent', 'outdent']" />`
    };
    readonly code2: Code = {
        html: `<p-gantt-root [value]="model" projectId="venue" [(view)]="view">
    <p-gantt-toolbar><gantt-toolbar-ui /></p-gantt-toolbar>
    <p-gantt-workspace [hidden]="view() !== 'tasks'">
        <p-gantt-grid />
        <p-gantt-timeline />
    </p-gantt-workspace>
    <p-gantt-resource-panel [hidden]="view() === 'tasks'" />
</p-gantt-root>`
    };
}
