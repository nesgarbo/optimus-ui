import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-api-context-actions-and-handles-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Root exposes <i>getStore()</i>, <i>getSnapshot()</i>, and <i>getActions()</i>. Store <i>getSnapshot()</i> and <i>getServerSnapshot()</i> share one cached immutable snapshot per publication. Read <i>getPublication()</i> for identity,
                status, diagnostics, dirty state, and Undo and Redo availability. Workspace, Grid, Timeline, and Editor expose <i>focus()</i>. Timeline also exposes <i>reveal(task)</i>.
            </p>
            <p>
                Actions provide <i>execute</i>, <i>createDependency</i>, <i>linkTasks</i>, <i>unlinkTasks</i>, <i>undo</i>, <i>redo</i>, <i>select</i>, <i>reveal</i>, <i>edit</i>, <i>closeEditor</i>, <i>setExpanded</i>, <i>setView</i>,
                <i>setProjection</i>, <i>getAvailability</i>, and <i>captureExportContext</i>. Action facades expire with their owning session. <i>createDependency</i> requires the real native event. Its synchronous
                <i>linkCreate.preventDefault()</i> review can cancel the default transaction. <i>linkTasks(tasks, jsEvent)</i> links the tasks in order, finish-to-start, as one transaction and fires <i>linkCreate</i> for each new pair; a veto on any
                pair cancels them all. <i>unlinkTasks(tasks)</i> removes the links among several tasks, or every link of one task. Both skip collapsed and filtered tasks, announce their result in the root's live region, and resolve <i>noop</i> when
                nothing changes. See <a [routerLink]="'/gantt/features/scheduling/dependencies'" fragment="link-selected-tasks" class="doc-link">Link selected tasks</a>.
            </p>
            <p>
                <i>captureExportContext()</i> detaches the current root's accepted snapshot, configured and projected columns, projection, selection, portable bindings, and viewport. Supply it as the optional third argument to preflight, export, or
                print. Captured schedule columns include their resolved header text. Resource output has separate resource representations.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiContextActionsAndHandlesDoc {}
