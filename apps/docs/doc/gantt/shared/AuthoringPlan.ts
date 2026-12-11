import { Directive, computed, signal } from '@angular/core';
import { injectGanttStore, type GanttCommit, type GanttDiagnostic, type GanttLinkCreateEvent, type GanttReadonly, type GanttTaskRef } from '@openng/optimus-ui/gantt';
import { authoringModel } from '@/doc/gantt/shared/authoring-model';

/** The delivery plan behind the authoring demos: a managed Store with a team resource, a load histogram and a reviewable dependency veto. */
@Directive()
export class AuthoringPlan {
    readonly store = injectGanttStore(authoringModel, { calculation: { kind: 'project', projectId: 'delivery' } });
    readonly readOnly = signal(false);
    readonly pauseDependencies = signal(false);
    readonly dependencyCount = signal(authoringModel.dependencies.length);
    readonly dependencyReview = computed(() => this.diagnostics().find((diagnostic) => diagnostic.code === 'dependency-review'));

    reviewDependency(event: GanttLinkCreateEvent): void {
        if (!this.pauseDependencies()) return;

        event.preventDefault();
        this.diagnostics.set([
            {
                code: 'dependency-review',
                severity: 'warning',
                category: 'conflict',
                message: 'New dependencies are paused. Turn off the pause and try again.',
                path: 'dependencies',
                entities: [{ kind: 'task', id: event.dependency.to.taskId, projectId: event.dependency.to.projectId }],
                recoveries: [{ id: 'inspect', label: 'Inspect task', action: 'inspect' }]
            }
        ]);
    }

    readonly selection = signal<readonly GanttTaskRef[]>([{ projectId: 'delivery', taskId: 'design' }]);
    readonly expanded = signal<readonly GanttTaskRef[]>([{ projectId: 'delivery', taskId: 'release' }]);
    readonly resource = { scope: 'project' as const, projectId: 'delivery', resourceId: 'team' };
    readonly range = { start: '2026-11-16T00:00:00Z', end: '2026-11-20T00:00:00Z' };
    readonly bucket = signal<'day' | 'week' | 'month'>('day');
    readonly diagnostics = signal<readonly GanttDiagnostic[]>([]);

    acceptCommit(commit: GanttReadonly<GanttCommit>): void {
        const removed = commit.authored.records.filter((record) => record.collection === 'tasks' && record.after === null);
        const keep = (refs: readonly GanttTaskRef[]) => refs.filter((ref) => !removed.some(({ key }) => 'projectId' in key && key.projectId === ref.projectId && 'id' in key && key.id === ref.taskId));
        const delta = commit.authored.records.filter((record) => record.collection === 'dependencies').reduce((sum, { before, after }) => sum + Number(!!after) - Number(!!before), 0);

        if (removed.length) {
            this.expanded.update(keep);
            this.selection.update(keep);
        }

        if (delta) this.dependencyCount.update((count) => count + delta);

        this.diagnostics.set([]);
    }
}
