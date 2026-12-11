import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-aria-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The task Grid owns treegrid semantics with logical row and column indices. Rows report <i>aria-selected</i>, and the treegrid adds <i>aria-multiselectable="true"</i> when <i>selectionMode</i> is <i>'multiple'</i>. Timeline bars report
                their selection with <i>aria-pressed</i>. A summary bar's name includes the same completion percentage its default bar fill shows: the summary's own completion when it has one, otherwise the rollup of the work under it, unless the
                project sets <i>physicalRollup: 'none'</i>. Override <i>formatSummaryProgress</i> in <i>[text]</i> to translate that phrase. It receives the kind label and the percentage already formatted for the root locale. After a Shift or
                Ctrl/Cmd gesture, Ctrl/Cmd+A, or Escape, the root's polite live region announces the selected count or that the selection was cleared. Override <i>formatSelectedTasks</i> and <i>selectionCleared</i> in <i>[text]</i> to translate them.
                The toolbar's link commands announce <i>formatLinksCreated</i>, <i>formatLinksRemoved</i>, <i>linkNeedsTwoTasks</i>, <i>tasksAlreadyLinked</i>, or <i>noLinksToRemove</i>, followed by <i>formatSkippedHiddenTasks</i> when collapsed or
                filtered tasks were skipped. Focus stays on the task. The row action keys announce <i>formatDeletedTasks</i>, <i>formatIndentedTasks</i>, <i>formatOutdentedTasks</i>, or <i>invalidOutlineDestination</i>, with the same skipped count.
                Focus stays on the row after indent and outdent, moves to a neighboring row after Delete, and moves to the new task's row before its editor opens after Insert. <i>newTask</i> names the inserted task. Timeline relationships have
                descriptions without making each mark a tab stop. Keep the runtime focus wrappers and treegrid roles. Custom editors own their native controls, labels, composition events, and text selection.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityAriaOwnershipDoc {}
