import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import type { GanttDiagnostic, GanttReadonly } from '@openng/optimus-ui/types/gantt';
import { inject } from '@angular/core';
import { GANTT_ROOT } from './gantt-context';
import { GanttEditorStylesUI } from './gantt-ui-shared';

/**
 * The copied conflict widget: while the plan has a conflict (the calculation is conflicted or partial, or a diagnostic is an error or a conflict), it lists the diagnostics with a
 * button that reveals the task each one names. It renders nothing otherwise. Place it inside the root.
 *
 * @group Components
 */
@Component({
    selector: 'gantt-conflict-ui',
    standalone: true,
    imports: [ButtonDirective, GanttEditorStylesUI],
    template: `
        @if (items().length) {
            <gantt-editor-styles-ui />
            <section class="gantt-conflict" [attr.aria-label]="text().calculationDiagnostics">
                <ul class="gantt-editor-records" role="list">
                    @for (item of items(); track $index) {
                        <li class="gantt-editor-field-content">
                            <p>{{ item.message }}</p>
                            @if (item.task; as task) {
                                <button pButton type="button" size="small" severity="secondary" [outlined]="true" [attr.aria-label]="'Show task: ' + task.name" (click)="reveal(item.diagnostic)">Show task</button>
                            }
                        </li>
                    }
                </ul>
            </section>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttConflictUI {
    private readonly gantt = inject(GANTT_ROOT);
    protected readonly text = this.gantt.context.text;

    /** Diagnostics of a rejected edit to list next to the plan's own conflicts (the `operationError` diagnostics). All of them are shown. */
    readonly diagnostics = input<readonly GanttReadonly<GanttDiagnostic>[] | undefined>(undefined);

    protected readonly items = computed(() => {
        const snapshot = this.gantt.context.snapshot();
        const conflicted = snapshot.status === 'conflicted' || snapshot.status === 'partial';
        const text = this.text();
        const seen = new Set<string>();
        const out: { diagnostic: GanttReadonly<GanttDiagnostic>; message: string; task: { name: string } | null }[] = [];
        const supplied = new Set<GanttReadonly<GanttDiagnostic>>(this.diagnostics() ?? []);
        for (const item of [...(this.diagnostics() ?? []), ...snapshot.diagnostics, ...(snapshot.schedule?.diagnostics ?? [])]) {
            const blocking = supplied.has(item) || item.severity === 'error' || item.severity === 'fatal' || item.category === 'conflict';
            if (!blocking && !(conflicted && item.category === 'capacity')) continue;
            const key = `${item.code}\u0000${item.path}\u0000${item.message}`;
            if (seen.has(key)) continue;
            seen.add(key);
            let message = item.message;
            try {
                message = text.formatDiagnostic(item as GanttDiagnostic);
            } catch {
                /* keep the message of the diagnostic */
            }
            const entity = item.entities.find((candidate) => candidate.kind === 'task' && candidate.projectId !== undefined);
            const task = entity ? snapshot.model.tasks.find((record) => record.projectId === entity.projectId && record.id === entity.id) : undefined;
            out.push({ diagnostic: item, message, task: task ? { name: task.name } : null });
        }
        return out;
    });

    protected reveal(item: GanttReadonly<GanttDiagnostic>): void {
        const entity = item.entities.find((candidate) => candidate.kind === 'task' && candidate.projectId !== undefined);
        if (entity?.projectId !== undefined) this.gantt.focusTask({ projectId: entity.projectId, taskId: entity.id });
    }
}
