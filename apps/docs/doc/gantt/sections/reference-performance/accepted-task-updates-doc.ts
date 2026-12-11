import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-performance-accepted-task-updates-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                With scalar row height, row and time virtualization, and a task view without sorting, grouping, or filtering, Angular can reuse row positions for a verified sparse edit. The Grid and Timeline bind mounted rows to the latest accepted
                records. The Timeline can also reuse time cells when the date range and axis inputs match. Structural edits, changes that affect row membership, and Stores supplied through a custom implementation run full projection.
            </p>
            <p>
                For eligible edits, Undo, and Redo, the managed Worker sends changed schedule rows. The Store checks those rows against the last confirmed revision and reuses unchanged immutable rows. Each snapshot still holds the complete plan for
                its own revision.
            </p>
            <p>
                On a confirmed managed revision, an eligible working-duration edit prepares the edited leaf and its flat, report-only work assignments together. The Store calculates their work with the same effort and calendar rules and validates the
                changed records before staging the schedule.
            </p>
            <p>
                Use <i>store.getPublication()</i> for status and history controls. Read <i>store.getSnapshot()</i>, <i>root.getSnapshot()</i>, or <i>GANTT_CONTEXT.snapshot()</i> when you need the complete accepted plan. In performance measurements,
                record explicit full reads by application controls or templates alongside the built-in render work.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferencePerformanceAcceptedTaskUpdatesDoc {}
