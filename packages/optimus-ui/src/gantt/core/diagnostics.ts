/**
 * Diagnostic and result helpers shared by the engine. A `GanttDiagnostic` always carries a stable `code`, a human message, a JSON-path-like
 * `path`, the entities it concerns and the recoveries the host can offer.
 */
import type { GanttDiagnostic, GanttId, GanttRange, GanttResult } from '@openng/optimus-ui/types/gantt';

export type DiagnosticEntity = { id: GanttId; kind: string; projectId?: GanttId };
export type DiagnosticRecovery = GanttDiagnostic['recoveries'][number];

export interface DiagnosticInit {
    category?: GanttDiagnostic['category'];
    entities?: readonly DiagnosticEntity[];
    path?: string;
    range?: GanttRange;
    recoveries?: readonly DiagnosticRecovery[];
    severity?: GanttDiagnostic['severity'];
    source?: GanttDiagnostic['source'];
}

/** Builds a diagnostic. Defaults: category `structure`, severity `error`, path `$`, no entities, no recoveries. */
export function diagnostic(code: string, message: string, init: DiagnosticInit = {}): GanttDiagnostic {
    const result: GanttDiagnostic = {
        category: init.category ?? 'structure',
        code,
        entities: init.entities ?? [],
        message,
        path: init.path ?? '$',
        recoveries: init.recoveries ?? [],
        severity: init.severity ?? 'error'
    };
    if (init.range) (result as { range?: GanttRange }).range = init.range;
    if (init.source) (result as { source?: GanttDiagnostic['source'] }).source = init.source;
    return result;
}

export type FailureReason = Extract<GanttResult<never>, { ok: false }>['reason'];

export const ok = <T>(value: T, diagnostics: readonly GanttDiagnostic[] = []): GanttResult<T> => ({ diagnostics, ok: true, value });
export const fail = <T = never>(reason: FailureReason, diagnostics: readonly GanttDiagnostic[]): GanttResult<T> => ({ diagnostics, ok: false, reason });

/** Whether a diagnostic blocks acceptance (`error` or `fatal`). */
export const isBlocking = (item: Pick<GanttDiagnostic, 'severity'>): boolean => item.severity === 'error' || item.severity === 'fatal';

export const entity = (kind: string, id: GanttId, projectId?: GanttId): DiagnosticEntity => (projectId === undefined ? { id, kind } : { id, kind, projectId });

export const taskEntity = (ref: { projectId: GanttId; taskId: GanttId }): DiagnosticEntity => ({ id: ref.taskId, kind: 'task', projectId: ref.projectId });
