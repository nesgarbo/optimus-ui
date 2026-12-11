import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-slots-contexts-accepted-snapshots-and-rollup-progress-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Template value</th>
                            <th>Injected field from <i>&#64;openng/optimus-ui/gantt</i></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Taskbar <i>snapshot</i></td>
                            <td><i>GanttReadonly&lt;GanttSnapshot&gt;</i></td>
                            <td><i>GANTT_TASKBAR_CONTEXT.snapshot: Signal&lt;GanttReadonly&lt;GanttSnapshot&gt;&gt;</i></td>
                        </tr>
                        <tr>
                            <td>Taskbar <i>rollupProgress</i></td>
                            <td><i>number | null</i></td>
                            <td><i>GANTT_TASKBAR_CONTEXT.rollupProgress: Signal&lt;number | null&gt;</i></td>
                        </tr>
                        <tr>
                            <td>Diagnostics <i>snapshot</i></td>
                            <td><i>GanttReadonly&lt;GanttSnapshot&gt; | null</i></td>
                            <td><i>GANTT_DIAGNOSTICS_CONTEXT.snapshot: Signal&lt;GanttReadonly&lt;GanttSnapshot&gt; | null&gt;</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Read the values with <i>let bar</i>, <i>let-panel="context"</i>, or a named binding such as <i>let-accepted="snapshot"</i>. Call the corresponding signal from an injected child. The snapshot is shared across slots on the same
                publication. Virtualized rows use the snapshot for their mounted task and schedule. During gestures, <i>layout</i> can preview geometry while snapshot and progress stay on accepted data. An accepted edit, undo, redo, or replacement
                refreshes the payload.
            </p>
            <p>
                Diagnostics uses the snapshot that supplied its calculation messages. It returns <i>null</i> before a source is accepted, and an accepted pending snapshot can have <i>schedule: null</i>. Source and operation messages can lack a
                matching forecast.
            </p>
            <p>
                <i>rollupProgress</i> is an unrounded percentage from 0 to 100. It weights physical, duration, then work completion by accepted scheduled working seconds, with missing completion treated as zero. Eligible descendants are active leaf
                tasks with status <i>scheduled</i> or <i>manual</i>, both bounds, and positive working duration. Each split or overlapping task counts once, and nested summaries contribute their eligible leaves. Milestones and elapsed-only durations
                have zero weight. Usable leaves from a partial schedule can contribute. A non-summary or zero eligible weight returns <i>null</i>. Filtering, sorting, and collapsing rows preserve the rollup. Native summary paint, the summary's
                accessible name, and <i>bar.progress</i> use the summary's own completion when it has one, including 0. Without one they use <i>rollupProgress</i>, or 0 when it is <i>null</i> or the project sets <i>settings.physicalRollup</i> to
                <i>'none'</i>.
            </p>
            <p>When constructing synthetic taskbar or diagnostics payloads in TypeScript, supply the new required fields.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceSlotsContextsAcceptedSnapshotsAndRollupProgressDoc {}
