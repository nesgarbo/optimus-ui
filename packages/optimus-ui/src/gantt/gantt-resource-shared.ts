/**
 * Pure helpers shared by the resource parts (the panel, the histogram and the resource editor): resource identity, the assignments of a resource, the load query and the
 * text of effort. No Angular and no DOM.
 */
import type {
    GanttAssignmentRecord,
    GanttDiagnostic,
    GanttLoadResult,
    GanttModel,
    GanttProjectRecord,
    GanttRange,
    GanttReadonly,
    GanttResourceRecord,
    GanttResourceRef,
    GanttResult,
    GanttSnapshot,
    GanttTaskRef,
    GanttWork
} from '@openng/optimus-ui/types/gantt';
import { queryGanttLoad } from './core/queries';
import { displayGanttQuantity } from './core/quantity';
import { diagnostic } from './core/diagnostics';

/** The identity of a resource as a reference. */
export function resourceRefOf(record: GanttReadonly<GanttResourceRecord>): GanttResourceRef {
    return record.scope.kind === 'document' ? { resourceId: record.id, scope: 'document' } : { projectId: record.scope.projectId, resourceId: record.id, scope: 'project' };
}

/** A stable text key of a resource reference. */
export const resourceKey = (ref: GanttReadonly<GanttResourceRef>): string => `${ref.scope}\u0000${ref.scope === 'project' ? ref.projectId : ''}\u0000${ref.resourceId}`;

/** Whether two references name the same resource (the scope and the project qualifier both count). */
export const sameResource = (a: GanttReadonly<GanttResourceRef> | null | undefined, b: GanttReadonly<GanttResourceRef> | null | undefined): boolean => !!a && !!b && resourceKey(a) === resourceKey(b);

/** Whether a resource is visible from a project: a document resource always is, a project resource only from its own project. */
export const resourceInProject = (record: GanttReadonly<GanttResourceRecord>, projectId: string): boolean => record.scope.kind === 'document' || record.scope.projectId === projectId;

/** The assignments that point at a resource. */
export function assignmentsOf(model: GanttReadonly<GanttModel>, ref: GanttReadonly<GanttResourceRef>, projectId?: string): readonly GanttReadonly<GanttAssignmentRecord>[] {
    const key = resourceKey(ref);
    return model.assignments.filter((assignment) => resourceKey(assignment.resource) === key && (projectId === undefined || assignment.projectId === projectId));
}

/** The resource record a reference names, or undefined. */
export function resourceOf(model: GanttReadonly<GanttModel>, ref: GanttReadonly<GanttResourceRef> | null | undefined): GanttReadonly<GanttResourceRecord> | undefined {
    if (!ref) return undefined;
    const key = resourceKey(ref);
    return model.resources.find((record) => resourceKey(resourceRefOf(record)) === key);
}

/** The task references of some assignments, once each, in order. */
export function uniqueTasks(assignments: readonly GanttReadonly<GanttAssignmentRecord>[]): GanttTaskRef[] {
    const seen = new Set<string>();
    const out: GanttTaskRef[] = [];
    for (const { task } of assignments) {
        const key = `${task.projectId}\u0000${task.taskId}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ projectId: task.projectId, taskId: task.taskId });
    }
    return out;
}

/** The accepted load of a snapshot, never throwing: a failed query is a result with its diagnostics. */
export function queryLoad(snapshot: GanttReadonly<GanttSnapshot>, options: { bucket: 'day' | 'week' | 'month'; range: GanttRange; resources?: readonly GanttResourceRef[]; zone: string }): GanttResult<GanttLoadResult> {
    try {
        return queryGanttLoad(snapshot as GanttSnapshot, options);
    } catch (error) {
        return { diagnostics: [diagnostic('invalid-input', error instanceof Error ? error.message : 'The load query failed.', { category: 'format', path: '$.options' })], ok: false, reason: 'failed' };
    }
}

/** The project the panels show: the active project of the root. */
export function activeProjectOf(snapshot: GanttReadonly<GanttSnapshot>, projectId: string): GanttReadonly<GanttProjectRecord> | undefined {
    const projects = snapshot.model.projects;
    return projects.find((project) => project.id === projectId) ?? (projects.length === 1 ? projects[0] : undefined);
}

const hourFormats = new Map<string, Intl.NumberFormat>();

/** `16 hr`: an effort in hours, short unit, in the locale. */
export function formatEffort(work: GanttReadonly<GanttWork>, locale: string): string {
    let hours: number;
    try {
        hours = Number(displayGanttQuantity(work as GanttWork, { maximumFractionDigits: 2, unit: 'hour' }).value);
    } catch {
        hours = Number.NaN;
    }
    const key = locale;
    let format = hourFormats.get(key);
    if (!format) {
        try {
            format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, style: 'unit', unit: 'hour', unitDisplay: 'short' });
        } catch {
            format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, style: 'unit', unit: 'hour', unitDisplay: 'short' });
        }
        hourFormats.set(key, format);
    }
    return format.format(Number.isFinite(hours) ? hours : 0);
}

/** The effort of a work in hours as a number (0 for an invalid quantity). */
export function effortHours(work: GanttReadonly<GanttWork>): number {
    try {
        const value = Number(displayGanttQuantity(work as GanttWork, { maximumFractionDigits: 9, unit: 'hour' }).value);
        return Number.isFinite(value) ? value : 0;
    } catch {
        return 0;
    }
}

/** The diagnostics of a load result, whichever way it went. */
export const loadDiagnostics = (result: GanttResult<GanttLoadResult>): readonly GanttDiagnostic[] => (result.ok ? result.value.diagnostics : result.diagnostics);
