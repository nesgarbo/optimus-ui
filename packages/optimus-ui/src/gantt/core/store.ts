/**
 * The Gantt store: one authored authority with cached immutable snapshots, atomic edits, host acceptance, history and an explicit lifetime.
 *
 * A transaction is a list of commands against a complete base context. The store applies them to a draft, normalizes and validates the draft
 * into a candidate model, calculates the candidate schedule and then, depending on the mode, commits it (managed) or publishes it as a
 * proposal that the host acknowledges (controlled). Pure TypeScript: no Angular, no DOM.
 */
import type {
    GanttAcknowledgement,
    GanttAssignmentRecord,
    GanttAuthoredDelta,
    GanttBaselineRecord,
    GanttCalculationContext,
    GanttCalculationRequest,
    GanttCapability,
    GanttChange,
    GanttCollection,
    GanttCommand,
    GanttCommit,
    GanttDiagnostic,
    GanttExecutor,
    GanttId,
    GanttModel,
    GanttOrigin,
    GanttPreview,
    GanttProposal,
    GanttPublication,
    GanttPublicationRef,
    GanttReadonly,
    GanttRecordKey,
    GanttResult,
    GanttSaveCheckpoint,
    GanttSchedule,
    GanttScheduledDelta,
    GanttSnapshot,
    GanttStore,
    GanttStoreOptions,
    GanttTaskRecord,
    GanttTaskRef,
    GanttTransaction,
    GanttTransactionResult,
    GanttVersionContext
} from '@openng/optimus-ui/types/gantt';
import { decimalToMilliseconds, formatDecimal, parseDecimal } from './decimal';
import { diagnostic, fail, isBlocking, ok } from './diagnostics';
import { buildModel, deepFreeze, jsonEqual, newId } from './model';
import { calculateSchedule, calculationContext } from './scheduler';
import { formatInstant, parseInstant } from './time';

type Model = GanttReadonly<GanttModel>;
type Loose = Record<string, unknown>;
type Diagnostic = GanttDiagnostic;

export const COLLECTIONS: readonly GanttCollection[] = [
    'assignments',
    'baselines',
    'calendars',
    'costs',
    'customFields',
    'dependencies',
    'extensions',
    'externalIds',
    'levelingDecisions',
    'projects',
    'provenance',
    'rateTables',
    'resources',
    'scenarios',
    'tasks',
    'versions'
];

const DEFAULT_HISTORY_LIMIT = 100;
const DEFAULT_RECEIPT_LIMIT = 1000;

// ---------------------------------------------------------------------------------------------------------------------------------
// Keys and diffs
// ---------------------------------------------------------------------------------------------------------------------------------

function canon(value: unknown): string {
    if (Array.isArray(value)) return `[${value.map(canon).join(',')}]`;
    if (typeof value === 'object' && value !== null) {
        const entries = Object.entries(value as Loose)
            .filter(([, item]) => item !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
        return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canon(item)}`).join(',')}}`;
    }
    return JSON.stringify(value) ?? 'null';
}

/** The scoped identity of an authored record in a collection. */
export function recordKey(collection: GanttCollection, record: unknown): GanttRecordKey {
    const item = record as Loose;
    switch (collection) {
        case 'tasks':
        case 'dependencies':
        case 'assignments':
            return { id: item['id'] as string, kind: 'entity', projectId: item['projectId'] as string };
        case 'resources':
            return { id: item['id'] as string, kind: 'entity', scope: item['scope'] as never };
        case 'externalIds': {
            const key: Loose = { entity: item['entity'], fileId: item['fileId'], kind: 'external-id', localId: item['localId'], system: item['system'] };
            if (item['projectId'] !== undefined) key['projectId'] = item['projectId'];
            return key as never;
        }
        case 'extensions':
            return { kind: 'extension', namespace: item['namespace'] as string };
        default:
            return { id: item['id'] as string, kind: 'entity' };
    }
}

const keyText = (collection: GanttCollection, key: GanttRecordKey): string => `${collection}\u0000${canon(key)}`;

function indexRecords(collection: GanttCollection, records: readonly unknown[]): Map<string, { index: number; record: unknown; key: GanttRecordKey }> {
    const out = new Map<string, { index: number; record: unknown; key: GanttRecordKey }>();
    records.forEach((record, index) => {
        const key = recordKey(collection, record);
        out.set(keyText(collection, key), { index, key, record });
    });
    return out;
}

/** True when two models carry the same authored content, whatever their revisions. */
export function authoredEqual(a: Model, b: Model): boolean {
    if (a === b) return true;
    if (a.id !== b.id || a.name !== b.name || !jsonEqual(a.currency, b.currency) || !jsonEqual(a.schemaVersion, b.schemaVersion)) return false;
    for (const collection of COLLECTIONS) {
        const left = a[collection] as readonly unknown[];
        const right = b[collection] as readonly unknown[];
        if (left === right) continue;
        if (left.length !== right.length) return false;
        for (let index = 0; index < left.length; index++) if (left[index] !== right[index] && !jsonEqual(left[index], right[index])) return false;
    }
    return true;
}

const metadataOf = (model: Model): GanttAuthoredDelta['document'] extends infer D ? (D extends { before: infer M } ? M : never) : never =>
    ({ ...(model.currency ? { currency: model.currency } : {}), editRevision: model.editRevision, id: model.id, name: model.name, schemaVersion: model.schemaVersion, settingsRevision: model.settingsRevision }) as never;

function diffAuthored(before: Model, after: Model): { changes: GanttChange[]; delta: GanttAuthoredDelta } {
    const changes: GanttChange[] = [];
    const records: GanttAuthoredDelta['records'][number][] = [];
    const order: GanttAuthoredDelta['order'][number][] = [];
    for (const collection of COLLECTIONS) {
        const left = before[collection] as readonly unknown[];
        const right = after[collection] as readonly unknown[];
        if (left === right) continue;
        const was = indexRecords(collection, left);
        const now = indexRecords(collection, right);
        for (const [text, current] of now) {
            const previous = was.get(text);
            if (!previous) {
                records.push({ after: current.record, before: null, collection, key: current.key } as never);
                order.push({ after: current.index, before: null, collection, key: current.key });
            } else {
                if (previous.record !== current.record && !jsonEqual(previous.record, current.record)) records.push({ after: current.record, before: previous.record, collection, key: current.key } as never);
                if (previous.index !== current.index) order.push({ after: current.index, before: previous.index, collection, key: current.key });
            }
        }
        for (const [text, previous] of was) {
            if (!now.has(text)) {
                records.push({ after: null, before: previous.record, collection, key: previous.key } as never);
                order.push({ after: null, before: previous.index, collection, key: previous.key });
            }
        }
    }
    for (const record of records) changes.push({ after: record.after, before: record.before, collection: record.collection, key: record.key } as never);
    const meta = metadataOf(after);
    const previous = metadataOf(before);
    const documentChanged = before.name !== after.name || !jsonEqual(before.currency, after.currency);
    return { changes, delta: { document: documentChanged ? { after: meta, before: previous } : null, order, records } };
}

function diffScheduled(before: GanttReadonly<GanttSchedule> | null, after: GanttReadonly<GanttSchedule>): GanttScheduledDelta {
    const taskKey = (entry: GanttTaskRef): string => `${entry.projectId}\u0000${entry.taskId}`;
    const dependencyKey = (entry: { dependencyId: string; projectId: string }): string => `${entry.projectId}\u0000${entry.dependencyId}`;
    const assignmentKey = (entry: { assignmentId: string; projectId: string }): string => `${entry.projectId}\u0000${entry.assignmentId}`;
    const delta = <Entry, Key>(
        left: readonly Entry[],
        right: readonly Entry[],
        keyOf: (entry: Entry) => Key,
        textOf: (entry: Entry) => string
    ): { order: { after: number | null; before: number | null; key: Key }[]; records: { after: Entry | null; before: Entry | null; key: Key }[] } => {
        const was = new Map(left.map((entry, index) => [textOf(entry), { entry, index }]));
        const now = new Map(right.map((entry, index) => [textOf(entry), { entry, index }]));
        const records: { after: Entry | null; before: Entry | null; key: Key }[] = [];
        const order: { after: number | null; before: number | null; key: Key }[] = [];
        for (const [text, current] of now) {
            const previous = was.get(text);
            if (!previous) {
                records.push({ after: current.entry, before: null, key: keyOf(current.entry) });
                order.push({ after: current.index, before: null, key: keyOf(current.entry) });
            } else {
                if (!jsonEqual(previous.entry, current.entry)) records.push({ after: current.entry, before: previous.entry, key: keyOf(current.entry) });
                if (previous.index !== current.index) order.push({ after: current.index, before: previous.index, key: keyOf(current.entry) });
            }
        }
        for (const [text, previous] of was) {
            if (!now.has(text)) {
                records.push({ after: null, before: previous.entry, key: keyOf(previous.entry) });
                order.push({ after: null, before: previous.index, key: keyOf(previous.entry) });
            }
        }
        return { order, records };
    };
    const tasks = delta(
        before?.tasks ?? [],
        after.tasks,
        (entry) => entry.task,
        (entry) => taskKey(entry.task)
    );
    const dependencies = delta(
        before?.dependencies ?? [],
        after.dependencies,
        (entry) => ({ dependencyId: entry.dependencyId, projectId: entry.projectId }),
        (entry) => dependencyKey(entry)
    );
    const assignments = delta(
        before?.assignments ?? [],
        after.assignments,
        (entry) => entry.assignment,
        (entry) => assignmentKey(entry.assignment)
    );
    return {
        after: { context: after.context, diagnostics: after.diagnostics, status: after.status },
        assignmentOrder: assignments.order,
        assignments: assignments.records,
        before: before ? { context: before.context, diagnostics: before.diagnostics, status: before.status } : null,
        dependencies: dependencies.records,
        dependencyOrder: dependencies.order,
        overloads: before && jsonEqual(before.overloads, after.overloads) ? null : { after: after.overloads, before: before?.overloads ?? [] },
        taskOrder: tasks.order,
        tasks: tasks.records
    } as never;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------------------------------------------------------------

type Draft = { [K in GanttCollection]: unknown[] } & { currency?: unknown; id: string; name: string; schemaVersion: unknown };

interface CommandContext {
    model: Model;
    schedule: GanttReadonly<GanttSchedule> | null;
    context: GanttVersionContext;
}

const reject = (code: string, message: string, path = '$.commands', extra: { category?: Diagnostic['category']; entities?: Diagnostic['entities'] } = {}): Diagnostic =>
    diagnostic(code, message, { category: extra.category ?? 'conflict', entities: extra.entities, path });

const taskEntity = (ref: GanttTaskRef) => ({ id: ref.taskId, kind: 'task', projectId: ref.projectId });

function findTask(draft: Draft, ref: GanttTaskRef): { index: number; task: GanttTaskRecord } | null {
    const index = (draft.tasks as GanttTaskRecord[]).findIndex((task) => task.id === ref.taskId && task.projectId === ref.projectId);
    return index < 0 ? null : { index, task: draft.tasks[index] as GanttTaskRecord };
}

function protectedActualsChanged(before: GanttReadonly<GanttTaskRecord>, after: GanttReadonly<GanttTaskRecord>): boolean {
    const old = before.actuals;
    if (!old) return false;
    const kept = new Map((after.actuals?.segments ?? []).map((segment) => [segment.id, segment]));
    return old.segments.some((segment) => segment.protected && !jsonEqual(segment, kept.get(segment.id)));
}

function protectedPeriodsChanged(before: GanttReadonly<GanttAssignmentRecord>, after: GanttReadonly<GanttAssignmentRecord> | null): boolean {
    const protectedBefore = (before.actualPeriods ?? []).filter((period) => period.protected);
    if (!protectedBefore.length) return false;
    const now = after?.actualPeriods ?? [];
    return protectedBefore.some((period) => !now.some((candidate) => jsonEqual(candidate, period)));
}

function applyCommand(draft: Draft, command: GanttCommand, cx: CommandContext, flags: { replaced: Model | null }): Diagnostic[] {
    const at = (index: number): string => `$.commands[${index}]`;
    void at;
    switch (command.kind) {
        case 'put': {
            const collection = command.collection as GanttCollection;
            const list = draft[collection];
            const key = keyText(collection, recordKey(collection, command.record));
            const index = list.findIndex((record) => keyText(collection, recordKey(collection, record)) === key);
            if (index >= 0) {
                if (collection === 'tasks' && protectedActualsChanged(list[index] as never, command.record as never))
                    return [
                        reject('actuals-conflict', 'The edit would change protected actuals. Use a correct-actuals command to correct recorded history.', '$.commands', {
                            entities: [taskEntity({ projectId: (command.record as unknown as Loose)['projectId'] as string, taskId: (command.record as unknown as Loose)['id'] as string })]
                        })
                    ];
                if (collection === 'assignments' && protectedPeriodsChanged(list[index] as never, command.record as never))
                    return [reject('actuals-conflict', 'The edit would change protected actual periods. Use a correct-actuals command to correct recorded history.')];
                list[index] = command.record;
            } else list.push(command.record);
            return [];
        }
        case 'remove': {
            const collection = command.collection as GanttCollection;
            const list = draft[collection];
            const key = keyText(collection, command.key);
            const index = list.findIndex((record) => keyText(collection, recordKey(collection, record)) === key);
            if (index < 0) return [reject('invalid-reference', `The ${collection} record to remove does not exist.`, '$.commands')];
            list.splice(index, 1);
            return [];
        }
        case 'move-task': {
            const found = findTask(draft, command.task);
            if (!found) return [reject('invalid-reference', `Task "${command.task.taskId}" does not exist.`, '$.commands', { entities: [taskEntity(command.task)] })];
            const siblings = (draft.tasks as GanttTaskRecord[]).filter((task) => task.projectId === command.task.projectId && task.parentId === command.parentId && task.id !== command.task.taskId).sort((a, b) => a.order - b.order);
            const position = Math.max(0, Math.min(command.order, siblings.length));
            const arranged = [...siblings.slice(0, position), found.task, ...siblings.slice(position)];
            arranged.forEach((task, order) => {
                const index = (draft.tasks as GanttTaskRecord[]).findIndex((candidate) => candidate.id === task.id && candidate.projectId === task.projectId);
                const current = draft.tasks[index] as GanttTaskRecord;
                const moved = task === found.task;
                if (moved || current.order !== order) draft.tasks[index] = { ...current, order, ...(moved ? { parentId: command.parentId } : {}) };
            });
            return [];
        }
        case 'set-task-date': {
            const found = findTask(draft, command.task);
            if (!found) return [reject('invalid-reference', `Task "${command.task.taskId}" does not exist.`, '$.commands', { entities: [taskEntity(command.task)] })];
            if (parseInstant(command.at) === null) return [reject('invalid-input', 'The date must be an instant with a UTC offset.', '$.commands', { category: 'format' })];
            const record: Loose = { ...(found.task as unknown as Loose) };
            if (command.intent === 'manual') {
                record['mode'] = 'manual';
                record[command.edge] = command.at;
            } else {
                const backward = (cx.model.projects.find((project) => project.id === found.task.projectId)?.direction ?? 'forward') === 'backward';
                const kind = command.edge === 'start' ? (backward ? 'start-not-after' : 'start-not-before') : backward ? 'finish-not-after' : 'finish-not-before';
                record['constraint'] = { at: command.at, kind };
            }
            draft.tasks[found.index] = record;
            return [];
        }
        case 'correct-actuals': {
            const found = findTask(draft, command.task);
            if (!found) return [reject('invalid-reference', `Task "${command.task.taskId}" does not exist.`, '$.commands', { entities: [taskEntity(command.task)] })];
            if (typeof command.reason !== 'string' || !command.reason.trim()) return [reject('invalid-input', 'Correcting recorded actuals needs a reason.', '$.commands', { category: 'structure' })];
            draft.tasks[found.index] = { ...(found.task as object), actuals: command.actuals };
            if (command.assignments) {
                for (const record of command.assignments) {
                    const index = (draft.assignments as GanttAssignmentRecord[]).findIndex((candidate) => candidate.id === record.id && candidate.projectId === record.projectId);
                    if (index >= 0) draft.assignments[index] = record;
                    else draft.assignments.push(record);
                }
            }
            return [];
        }
        case 'redistribute-work': {
            const found = findTask(draft, command.task);
            if (!found) return [reject('invalid-reference', `Task "${command.task.taskId}" does not exist.`, '$.commands', { entities: [taskEntity(command.task)] })];
            let total = 0n;
            for (const share of command.shares) {
                const index = (draft.assignments as GanttAssignmentRecord[]).findIndex((candidate) => candidate.id === share.assignmentId && candidate.projectId === command.task.projectId && candidate.task.taskId === command.task.taskId);
                if (index < 0) return [reject('invalid-reference', `Assignment "${share.assignmentId}" does not belong to task "${command.task.taskId}".`, '$.commands')];
                const seconds = parseDecimal(String(share.work.value));
                if (seconds === null || seconds < 0n) return [reject('invalid-input', 'A work share must be a nonnegative decimal quantity.', '$.commands', { category: 'format' })];
                total += seconds;
                draft.assignments[index] = { ...(draft.assignments[index] as object), work: share.work };
            }
            const taskWork = found.task.work ? parseDecimal(String(found.task.work.value)) : null;
            if (taskWork !== null && taskWork !== total) return [reject('invalid-redistribution', 'The shares must add up to the task work.', '$.commands', { entities: [taskEntity(command.task)] })];
            return [];
        }
        case 'capture-baseline': {
            if (!cx.schedule) return [reject('schedule-unavailable', 'A baseline captures an accepted schedule; calculate the plan first.', '$.commands', { category: 'schedule' })];
            const project = cx.model.projects.find(({ id }) => id === command.projectId);
            if (!project) return [reject('invalid-reference', `Project "${command.projectId}" does not exist.`, '$.commands')];
            if (parseInstant(command.at) === null) return [reject('invalid-input', 'The capture time must be an instant with a UTC offset.', '$.commands', { category: 'format' })];
            const scheduled = new Map(cx.schedule.tasks.map((entry) => [`${entry.task.projectId}\u0000${entry.task.taskId}`, entry]));
            const record: GanttBaselineRecord = {
                assignments: cx.model.assignments.filter(({ projectId }) => projectId === command.projectId) as never,
                calendars: cx.model.calendars as never,
                capturedAt: command.at,
                context: cx.context,
                costs: cx.model.costs as never,
                id: command.id,
                name: command.name,
                projectSettings: [{ projectId: project.id, settings: project.settings }] as never,
                tasks: cx.model.tasks
                    .filter(({ projectId }) => projectId === command.projectId)
                    .map((task) => {
                        const entry = scheduled.get(`${task.projectId}\u0000${task.id}`);
                        const row: Loose = { segments: task.segments, task: { projectId: task.projectId, taskId: task.id } };
                        if (entry?.start) row['start'] = entry.start;
                        if (entry?.finish) row['finish'] = entry.finish;
                        if (entry?.duration) row['duration'] = entry.duration;
                        if (entry?.work) row['work'] = entry.work;
                        return row;
                    }) as never
            };
            draft.baselines.push(record);
            return [];
        }
        case 'replace-baseline': {
            const index = (draft.baselines as GanttBaselineRecord[]).findIndex(({ id }) => id === command.record.id);
            if (index < 0) return [reject('invalid-reference', `Baseline "${command.record.id}" does not exist.`, '$.commands')];
            if ((draft.baselines[index] as GanttBaselineRecord).capturedAt !== command.expectedCapturedAt) return [reject('baseline-conflict', 'The baseline changed since it was read.', '$.commands')];
            draft.baselines[index] = command.record;
            return [];
        }
        case 'reschedule-remaining': {
            const after = parseInstant(command.after);
            if (after === null) return [reject('invalid-input', 'The reschedule instant must have a UTC offset.', '$.commands', { category: 'format' })];
            const projectIndex = (draft.projects as GanttReadonly<GanttModel>['projects'][number][]).findIndex(({ id }) => id === command.projectId);
            if (projectIndex < 0) return [reject('invalid-reference', 'The remaining-work project does not exist.', '$.projectId')];
            for (const ref of command.tasks) {
                if (ref.projectId !== command.projectId || !findTask(draft, ref)) return [reject('invalid-reference', 'Remaining-work selection contains an unknown or foreign task.', '$.tasks')];
            }
            draft.projects[projectIndex] = { ...(draft.projects[projectIndex] as unknown as Loose), statusDate: command.after } as never;
            const iso = (ms: number): string => formatInstant(ms);
            for (const ref of command.tasks) {
                const found = findTask(draft, ref)!;
                const task = found.task;
                if (!task.active || task.placement === 'unscheduled' || task.mode === 'manual' || task.kind !== 'task' || task.actuals?.finish) continue;
                const actuals = task.actuals;
                const lastEnd = Math.max(-Infinity, ...(actuals?.segments.map((segment) => parseInstant(segment.range.end) ?? -Infinity) ?? []));
                const from = Math.max(after, lastEnd);
                if (task.segments.length) {
                    // The first movable split restarts at the status date; the splits after it keep their distance.
                    const movable = [...task.segments].sort((a, b) => a.order - b.order).filter((segment) => !segment.locked && (segment.start === undefined || (parseInstant(segment.start) ?? 0) >= lastEnd));
                    const first = movable[0];
                    if (!first) continue;
                    const shift = Math.max(0, from - (parseInstant(first.start ?? command.after) ?? after));
                    const segments = task.segments.map((segment) =>
                        movable.includes(segment)
                            ? {
                                  ...segment,
                                  ...(segment.start === undefined ? { start: iso(from) } : { start: iso((parseInstant(segment.start) ?? from) + shift) }),
                                  ...(segment.finish === undefined ? {} : { finish: iso((parseInstant(segment.finish) ?? from) + shift) })
                              }
                            : segment
                    );
                    draft.tasks[found.index] = { ...(task as unknown as Loose), segments } as never;
                    continue;
                }
                const total =
                    task.duration ??
                    (actuals?.duration && actuals.remainingDuration
                        ? { basis: actuals.duration.basis ?? 'working', unit: 'second', value: formatDecimal((parseDecimal(actuals.duration.value) ?? 0n) + (parseDecimal(actuals.remainingDuration.value) ?? 0n)) }
                        : undefined);
                if (!total) continue;
                const totalSeconds = parseDecimal(total.value) ?? 0n;
                const done = actuals?.duration ? (parseDecimal(actuals.duration.value) ?? 0n) : 0n;
                const remaining = actuals?.remainingDuration ?? (actuals?.duration ? { basis: total.basis ?? 'working', unit: 'second' as const, value: formatDecimal(totalSeconds > done ? totalSeconds - done : 0n) } : total);
                const begin = actuals?.start ?? actuals?.segments[0]?.range.start;
                const end = actuals?.segments.length ? actuals.segments[actuals.segments.length - 1].range.end : undefined;
                if (done > 0n && (!begin || !end)) return [reject('missing-input', 'Rescheduling historical duration requires its actual interval facts.', '$.actuals')];
                const segments = [
                    ...(done > 0n ? [{ duration: actuals!.duration!, finish: end, id: 'actual', locked: true, order: 0, origin: { kind: 'authored' }, start: begin }] : []),
                    { duration: remaining, id: 'remaining', locked: false, order: done > 0n ? 1 : 0, origin: { kind: 'authored' }, start: iso(from) }
                ];
                draft.tasks[found.index] = { ...(task as unknown as Loose), duration: total, segments } as never;
            }
            return [];
        }
        case 'replace-document': {
            const target = command.model as Model;
            if (target.id !== draft.id) return [reject('document-mismatch', 'replace-document cannot change the document ID.', '$.commands')];
            flags.replaced = target;
            for (const collection of COLLECTIONS) draft[collection] = [...(target[collection] as readonly unknown[])];
            draft.name = target.name;
            draft.currency = target.currency;
            draft.schemaVersion = target.schemaVersion;
            return [];
        }
        default:
            return [reject('unsupported-command', 'This extension command is not supported by this Store.', '$.commands', { category: 'capability' })];
    }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------------------------------------------------------------

interface HistoryEntry {
    after: Model;
    before: Model;
}

interface Prepared {
    candidate: Model;
    changes: GanttChange[];
    commit: { authored: GanttAuthoredDelta; scheduled: GanttScheduledDelta };
    diagnostics: Diagnostic[];
    history: { direction: 'undo' | 'redo'; entry: HistoryEntry } | null;
    proposal: GanttProposal;
    schedule: GanttReadonly<GanttSchedule>;
    source: { context: GanttVersionContext; epoch: number; revision: number };
    transaction: GanttReadonly<GanttTransaction>;
}

const result = (transaction: { id: GanttId }, status: GanttTransactionResult['status'], context: GanttVersionContext, diagnostics: readonly Diagnostic[] = []): GanttTransactionResult => ({
    context,
    diagnostics,
    status,
    transactionId: transaction.id
});

const info = (code: string, message: string, category: Diagnostic['category'] = 'conflict'): Diagnostic => diagnostic(code, message, { category, severity: 'info' });

function linked(signal?: AbortSignal, ...others: AbortSignal[]): { controller: AbortController; release: () => void } {
    const controller = new AbortController();
    const sources = [signal, ...others].filter((item): item is AbortSignal => !!item);
    const listeners: (() => void)[] = [];
    for (const source of sources) {
        if (source.aborted) controller.abort();
        else {
            const listener = (): void => controller.abort();
            source.addEventListener('abort', listener, { once: true });
            listeners.push(() => source.removeEventListener('abort', listener));
        }
    }
    return { controller, release: () => listeners.forEach((release) => release()) };
}

/** Creates a store over a complete model. Fails with the model's diagnostics when it is invalid. */
export function createGanttStore(input: Model, inputOptions: GanttStoreOptions): GanttResult<GanttStore> {
    const options = inputOptions ?? ({} as GanttStoreOptions);
    const problems: Diagnostic[] = [];
    if (!options.calculation || (options.calculation.kind !== 'project' && options.calculation.kind !== 'inspect')) problems.push(diagnostic('invalid-input', 'The store needs a calculation scope: a project or inspect.', { path: '$.calculation' }));
    if (options.mode !== undefined && options.mode !== 'managed' && options.mode !== 'controlled') problems.push(diagnostic('invalid-input', 'mode must be managed or controlled.', { path: '$.mode' }));
    if (options.historyLimit !== undefined && (!Number.isInteger(options.historyLimit) || options.historyLimit < 0)) problems.push(diagnostic('invalid-input', 'historyLimit must be a nonnegative integer.', { path: '$.historyLimit' }));
    if (options.receiptLimit !== undefined && options.receiptLimit !== 'lifetime' && (!Number.isInteger(options.receiptLimit) || options.receiptLimit < 0))
        problems.push(diagnostic('invalid-input', 'receiptLimit must be a nonnegative integer or lifetime.', { path: '$.receiptLimit' }));
    if (problems.length) return fail('invalid', problems);
    const built = buildModel(input, { materialize: false, previous: input });
    if (!built.model) return fail('invalid', built.diagnostics);
    if (options.calculation.kind === 'project') {
        const projectId = options.calculation.projectId;
        if (!built.model.projects.some(({ id }) => id === projectId))
            return fail('invalid', [diagnostic('invalid-reference', `Project "${projectId}" does not exist.`, { entities: [{ id: projectId, kind: 'project' }], path: '$.calculation.projectId' })]);
    }
    return ok(
        new Store(deepFreeze(built.model), options, built.diagnostics) as GanttStore,
        built.diagnostics.filter((item) => !isBlocking(item))
    );
}

class Store implements GanttStore {
    private model: Model;
    private schedule: GanttReadonly<GanttSchedule> | null = null;
    private saved: Model;
    private savedRevision: number;
    private unsaved = false;
    private host: { authority: string; token: string } | undefined;
    private epoch = 0;
    private readonly instanceId = newId();
    private publicationCount = 0;
    private disposed = false;
    private snapshot!: GanttReadonly<GanttSnapshot>;
    private publicationValue!: GanttPublication;
    private undoStack: HistoryEntry[] = [];
    private redoStack: HistoryEntry[] = [];
    private pending: { prepared: Prepared; settle: () => void } | null = null;
    private readonly receipts = new Map<string, GanttTransactionResult>();
    private readonly listeners = new Set<() => void>();
    private readonly commitListeners = new Set<(commit: GanttReadonly<GanttCommit>) => void>();
    private readonly proposalListeners = new Set<(proposal: GanttReadonly<GanttProposal>) => void>();
    private readonly lifetime = new AbortController();
    private inflight: { key: string; promise: Promise<GanttResult<GanttSchedule>> } | null = null;
    private readonly mode: 'managed' | 'controlled';
    private readonly inspect: boolean;
    private readonly historyLimit: number;
    private readonly receiptLimit: number;
    private readonly modelDiagnostics: Diagnostic[];
    private publicationRef!: GanttPublicationRef;

    constructor(
        model: Model,
        private readonly options: GanttStoreOptions,
        diagnostics: Diagnostic[]
    ) {
        this.model = model;
        this.saved = model;
        this.savedRevision = model.editRevision;
        this.host = options.hostVersion;
        this.mode = options.mode ?? 'managed';
        this.inspect = options.calculation.kind === 'inspect';
        this.historyLimit = options.historyLimit ?? DEFAULT_HISTORY_LIMIT;
        this.receiptLimit = options.receiptLimit === 'lifetime' ? Number.POSITIVE_INFINITY : (options.receiptLimit ?? DEFAULT_RECEIPT_LIMIT);
        this.modelDiagnostics = diagnostics;
        this.rebuildPublication();
    }

    // ---- identity and publication ---------------------------------------------------------------------------------------------

    private contextOf(model: Model = this.model): GanttVersionContext {
        const context: { -readonly [K in keyof GanttVersionContext]: GanttVersionContext[K] } = { documentId: model.id, editRevision: model.editRevision, editVersion: 1, settingsRevision: model.settingsRevision };
        if (this.host) context.hostVersion = this.host;
        return context;
    }

    private statusOf(): GanttSnapshot['status'] {
        if (this.disposed) return 'disposed';
        if (this.inspect) return 'inspection';
        if (!this.schedule) return 'pending';
        return this.schedule.status === 'complete' ? 'ready' : this.schedule.status === 'partial' ? 'partial' : 'conflicted';
    }

    private rebuildPublication(): void {
        this.publicationCount++;
        const context = Object.freeze(this.contextOf());
        this.publicationRef = Object.freeze({ context, epoch: this.epoch, id: `${this.instanceId}:${this.publicationCount}`, instanceId: this.instanceId });
        const diagnostics = Object.freeze(this.schedule ? [...this.schedule.diagnostics] : this.modelDiagnostics.filter((item) => !isBlocking(item)));
        const status = this.statusOf();
        const dirty = this.unsaved || !authoredEqual(this.model, this.saved);
        this.snapshot = Object.freeze({ canRedo: this.canRedo(), canUndo: this.canUndo(), diagnostics, dirty, model: this.model, schedule: this.schedule, status }) as never;
        this.publicationValue = Object.freeze({ canRedo: this.canRedo(), canUndo: this.canUndo(), diagnostics, dirty, ref: this.publicationRef, status });
    }

    private canUndo(): boolean {
        return !this.disposed && this.undoStack.length > 0;
    }

    private canRedo(): boolean {
        return !this.disposed && this.redoStack.length > 0;
    }

    private guard(action: () => void): void {
        try {
            action();
        } catch (error) {
            try {
                this.options.onObserverError?.(error instanceof Error ? error : new Error(String(error)));
            } catch {
                // An observer-error handler that throws must not break the store.
            }
        }
    }

    private publish(commit?: GanttCommit): void {
        this.rebuildPublication();
        for (const listener of [...this.listeners]) this.guard(listener);
        if (commit) for (const listener of [...this.commitListeners]) this.guard(() => listener(commit));
    }

    private remember(id: string, outcome: GanttTransactionResult): void {
        if (this.receiptLimit === 0) return;
        this.receipts.delete(id);
        this.receipts.set(id, outcome);
        while (this.receipts.size > this.receiptLimit) this.receipts.delete(this.receipts.keys().next().value as string);
    }

    private rejected(transaction: { id: GanttId }, diagnostics: readonly Diagnostic[], record = true): GanttTransactionResult {
        const outcome = result(transaction, 'rejected', this.contextOf(), diagnostics);
        if (record) this.remember(transaction.id, outcome);
        return outcome;
    }

    // ---- reading --------------------------------------------------------------------------------------------------------------

    getSnapshot = (): GanttReadonly<GanttSnapshot> => this.snapshot;
    getServerSnapshot = (): GanttReadonly<GanttSnapshot> => this.snapshot;
    getPublication = (): GanttPublication => this.publicationValue;
    getVersionContext = (): GanttVersionContext => this.publicationRef.context as GanttVersionContext;

    getCapabilities = (): readonly GanttCapability[] =>
        Object.freeze([
            { id: 'calculation', status: this.inspect ? 'unsupported' : 'enabled', ...(this.inspect ? { reason: 'This store only inspects a document.' } : {}) },
            { id: 'transactions', status: this.inspect ? 'unsupported' : 'enabled' },
            { id: 'history', status: this.inspect || this.historyLimit === 0 ? 'unsupported' : 'enabled' },
            { id: 'controlled-mode', status: this.mode === 'controlled' ? 'enabled' : 'not-loaded' },
            { id: 'executor', status: this.options.executor ? 'enabled' : 'not-loaded' },
            { id: 'baselines', status: 'enabled' },
            { id: 'resource-leveling', reason: 'Version 1 records leveling decisions but does not compute them.', status: 'deferred' },
            { id: 'scenarios', reason: 'Version 1 has no scenario calculator.', status: 'deferred' },
            { id: 'cluster-calculation', reason: 'Version 1 calculates one project at a time.', status: 'deferred' },
            { id: 'extension-commands', status: 'unsupported' }
        ] as GanttCapability[]);

    // ---- observers ------------------------------------------------------------------------------------------------------------

    private observe<T>(set: Set<T>, listener: T): () => void {
        if (this.disposed) return () => undefined;
        set.add(listener);
        return () => {
            set.delete(listener);
        };
    }

    subscribe = (listener: () => void): (() => void) => this.observe(this.listeners, listener);
    subscribeCommits = (listener: (commit: GanttReadonly<GanttCommit>) => void): (() => void) => this.observe(this.commitListeners, listener);
    subscribeProposals = (listener: (proposal: GanttReadonly<GanttProposal>) => void): (() => void) => this.observe(this.proposalListeners, listener);

    // ---- calculation ----------------------------------------------------------------------------------------------------------

    private async run(model: Model, signal: AbortSignal): Promise<GanttResult<GanttSchedule>> {
        const scope = this.options.calculation;
        if (scope.kind !== 'project') return fail('unsupported', [diagnostic('unsupported-calculation-scope', 'Inspection stores do not calculate.', { category: 'capability' })]);
        const context: GanttCalculationContext = calculationContext(model, scope, this.contextOf(model), { epoch: this.epoch, instanceId: this.instanceId, requestId: newId() });
        const request: GanttCalculationRequest = { context, model };
        try {
            if (signal.aborted) return fail('cancelled', [info('calculation-cancelled', 'The calculation was cancelled.')]);
            if (this.options.executor) {
                const outcome = await this.options.executor.run(request, signal);
                return outcome.ok ? ok(deepFreeze(outcome.value) as GanttSchedule, outcome.diagnostics) : outcome;
            }
            await Promise.resolve();
            if (signal.aborted) return fail('cancelled', [info('calculation-cancelled', 'The calculation was cancelled.')]);
            return ok(deepFreeze(calculateSchedule(model, context)) as GanttSchedule);
        } catch (error) {
            if (signal.aborted) return fail('cancelled', [info('calculation-cancelled', 'The calculation was cancelled.')]);
            return fail('failed', [diagnostic('calculation-failed', error instanceof Error ? error.message : 'The calculation failed.', { category: 'schedule' })]);
        }
    }

    calculate = async (options: { signal?: AbortSignal }): Promise<GanttResult<GanttSchedule>> => {
        if (this.disposed) return fail('disposed', [info('store-disposed', 'The store is disposed.', 'capability')]);
        const key = `${this.epoch}:${this.model.editRevision}:${this.model.settingsRevision}`;
        if (this.inflight?.key === key && !options?.signal) return this.inflight.promise;
        const { controller, release } = linked(options?.signal, this.lifetime.signal);
        const model = this.model;
        const epoch = this.epoch;
        const promise = (async (): Promise<GanttResult<GanttSchedule>> => {
            const outcome = await this.run(model, controller.signal);
            release();
            if (this.disposed) return fail('disposed', [info('store-disposed', 'The store is disposed.', 'capability')]);
            if (!outcome.ok) return outcome;
            if (this.model !== model || this.epoch !== epoch) return fail('stale', [info('stale-calculation', 'The model changed while it was calculated; the result was discarded.')]);
            this.schedule = outcome.value;
            this.publish();
            return outcome;
        })();
        if (!options?.signal) {
            this.inflight = { key, promise };
            void promise.finally(() => {
                if (this.inflight?.promise === promise) this.inflight = null;
            });
        }
        return promise;
    };

    // ---- transactions ---------------------------------------------------------------------------------------------------------

    private baseMatches(base: GanttVersionContext): boolean {
        return jsonEqual(base, this.contextOf());
    }

    /** Applies the commands, validates the candidate and calculates its schedule. Returns the prepared edit or the failing outcome. */
    private async prepare(transaction: GanttReadonly<GanttTransaction>, signal: AbortSignal, record: boolean): Promise<{ prepared: Prepared } | { outcome: GanttTransactionResult }> {
        const context = this.contextOf();
        if (this.disposed) return { outcome: this.rejected(transaction, [info('store-disposed', 'The store is disposed.', 'capability')], false) };
        if (this.inspect) return { outcome: this.rejected(transaction, [diagnostic('unsupported-calculation-scope', 'Inspection stores are read-only.', { category: 'capability' })], record) };
        if (!transaction || typeof transaction.id !== 'string' || !Array.isArray(transaction.commands))
            return { outcome: this.rejected({ id: String(transaction?.id ?? '') }, [diagnostic('invalid-input', 'A transaction needs an ID, a base context, an origin and commands.', { path: '$' })], false) };
        const known = this.receipts.get(transaction.id);
        if (known || this.pending?.prepared.transaction.id === transaction.id) return { outcome: result(transaction, 'duplicate', context, [info('duplicate-transaction', `Transaction "${transaction.id}" was already processed.`)]) };
        if (!this.baseMatches(transaction.base))
            return {
                outcome: result(transaction, 'stale', context, [
                    diagnostic('stale-revision', 'The transaction base is stale.', { category: 'conflict', recoveries: [{ action: 'retry', id: 'retry-on-current', label: 'Rebuild the edit on the current revision.' }] })
                ])
            };
        if (this.pending)
            return {
                outcome: this.rejected(
                    transaction,
                    [diagnostic('transaction-pending', 'Another transaction is waiting for the host decision.', { category: 'conflict', recoveries: [{ action: 'retry', id: 'retry-after-decision', label: 'Retry after the host decides.' }] })],
                    false
                )
            };
        const draft = { id: this.model.id, name: this.model.name } as Draft;
        for (const collection of COLLECTIONS) draft[collection] = [...(this.model[collection] as readonly unknown[])];
        draft.currency = this.model.currency;
        draft.schemaVersion = this.model.schemaVersion;
        const flags: { replaced: Model | null } = { replaced: null };
        const cx: CommandContext = { context, model: this.model, schedule: this.schedule };
        for (const command of transaction.commands) {
            const problems = applyCommand(draft, command, cx, flags);
            if (problems.length) return { outcome: this.rejected(transaction, problems, record) };
        }
        const projectsBefore = this.model.projects;
        const settingsChanged = draft.projects.length !== projectsBefore.length || draft.projects.some((project, index) => !jsonEqual((project as Loose)['settings'], (projectsBefore[index] as unknown as Loose | undefined)?.['settings']));
        const raw: Loose = { ...(draft as unknown as Loose), editRevision: this.model.editRevision + 1, editVersion: 1, settingsRevision: this.model.settingsRevision + (settingsChanged ? 1 : 0) };
        const built = buildModel(raw, { materialize: true, previous: this.model });
        if (!built.model) return { outcome: this.rejected(transaction, built.diagnostics, record) };
        const candidate = deepFreeze(built.model);
        if (authoredEqual(candidate, this.model))
            return {
                outcome: (() => {
                    const outcome = result(transaction, 'noop', context);
                    if (record) this.remember(transaction.id, outcome);
                    return outcome;
                })()
            };
        const epoch = this.epoch;
        const outcome = await this.run(candidate, signal);
        if (this.disposed) return { outcome: this.rejected(transaction, [info('store-disposed', 'The store is disposed.', 'capability')], false) };
        if (signal.aborted || (outcome.ok === false && outcome.reason === 'cancelled')) return { outcome: result(transaction, 'cancelled', this.contextOf(), [info('transaction-cancelled', 'The transaction was cancelled.')]) };
        if (epoch !== this.epoch || !this.baseMatches(context)) return { outcome: result(transaction, 'stale', this.contextOf(), [diagnostic('stale-revision', 'The transaction source has changed.', { category: 'conflict' })]) };
        if (!outcome.ok) return { outcome: this.rejected(transaction, outcome.diagnostics, record) };
        const schedule = outcome.value;
        const policy = transaction.calculationPolicy ?? 'require-feasible';
        const blocking = schedule.diagnostics.filter(isBlocking);
        if (policy === 'require-feasible' && (schedule.status === 'conflicted' || schedule.status === 'unsupported' || blocking.length)) {
            const reasons = blocking.length ? blocking : [diagnostic('infeasible-schedule', 'The edit leaves the schedule infeasible.', { category: 'schedule' })];
            return { outcome: this.rejected(transaction, reasons, record) };
        }
        const authored = diffAuthored(this.model, candidate);
        const changes: GanttChange[] = flags.replaced ? [{ after: candidate, before: this.model, collection: 'document' } as never] : authored.changes;
        const proposal: GanttProposal = { candidate, changes, diagnostics: [...built.diagnostics, ...schedule.diagnostics], epoch: this.epoch, instanceId: this.instanceId, schedule, transaction: transaction as never };
        const history = transaction.origin.kind === 'undo' || transaction.origin.kind === 'redo' ? this.historyTarget(transaction) : null;
        return {
            prepared: {
                candidate,
                changes,
                commit: { authored: authored.delta, scheduled: diffScheduled(this.schedule, schedule) },
                diagnostics: proposal.diagnostics as Diagnostic[],
                history,
                proposal: deepFreeze(proposal) as GanttProposal,
                schedule,
                source: { context, epoch, revision: this.model.editRevision },
                transaction
            }
        };
    }

    private historyTarget(transaction: GanttReadonly<GanttTransaction>): { direction: 'undo' | 'redo'; entry: HistoryEntry } | null {
        const direction = transaction.origin.kind === 'undo' ? 'undo' : 'redo';
        const entry = (direction === 'undo' ? this.undoStack : this.redoStack).at(-1);
        const command = transaction.commands[0];
        if (!entry || command?.kind !== 'replace-document') return null;
        const target = direction === 'undo' ? entry.before : entry.after;
        return (command.model as Model).id === target.id && authoredEqual(command.model as Model, target) ? { direction, entry } : null;
    }

    /** Approves the prepared edit with the host policy, then commits it (managed) or holds it for acknowledgement (controlled). */
    private finalize(prepared: Prepared): GanttTransactionResult {
        const { transaction } = prepared;
        if (this.disposed) return this.rejected(transaction, [info('store-disposed', 'The store is disposed.', 'capability')], false);
        if (prepared.source.epoch !== this.epoch || !this.baseMatches(prepared.source.context)) return result(transaction, 'stale', this.contextOf(), [diagnostic('stale-revision', 'The proposal source has changed.', { category: 'conflict' })]);
        if (this.pending) return this.rejected(transaction, [diagnostic('transaction-pending', 'Another transaction is waiting for the host decision.', { category: 'conflict' })], false);
        if (this.options.beforeTransaction) {
            let approved: unknown;
            try {
                approved = this.options.beforeTransaction({ readProposal: () => prepared.proposal });
            } catch (error) {
                this.guard(() => {
                    throw error;
                });
                approved = false;
            }
            if (approved !== true)
                return this.rejected(transaction, [diagnostic('transaction-veto', 'beforeTransaction rejected the candidate.', { category: 'conflict', recoveries: [{ action: 'cancel', id: 'discard-edit', label: 'Discard the edit.' }] })]);
        }
        if (this.mode === 'managed') return this.commit(prepared);
        this.pending = { prepared, settle: () => undefined };
        for (const listener of [...this.proposalListeners]) this.guard(() => listener(prepared.proposal));
        return result(
            transaction,
            'pending',
            this.contextOf(),
            prepared.diagnostics.filter((item) => item.severity !== 'info')
        );
    }

    private commit(prepared: Prepared): GanttTransactionResult {
        const { transaction } = prepared;
        const before = this.model;
        const basePublication = this.publicationRef;
        this.model = prepared.candidate;
        this.schedule = prepared.schedule;
        if (prepared.history) {
            const { direction, entry } = prepared.history;
            if (direction === 'undo') {
                this.undoStack.pop();
                this.redoStack.push(entry);
            } else {
                this.redoStack.pop();
                this.undoStack.push(entry);
            }
        } else {
            this.undoStack.push({ after: prepared.candidate, before });
            if (this.undoStack.length > this.historyLimit) this.undoStack.splice(0, this.undoStack.length - this.historyLimit);
            this.redoStack = [];
        }
        this.rebuildPublication();
        const commit: GanttCommit = {
            authored: prepared.commit.authored,
            basePublication,
            publication: this.publicationRef,
            scheduled: prepared.commit.scheduled,
            transaction: { base: transaction.base, id: transaction.id, origin: transaction.origin } as never
        };
        const outcome = result(
            transaction,
            'committed',
            this.contextOf(),
            prepared.diagnostics.filter((item) => item.severity !== 'info')
        );
        this.remember(transaction.id, outcome);
        this.publishAfterRebuild(deepFreeze(commit));
        return outcome;
    }

    private publishAfterRebuild(commit: GanttCommit): void {
        for (const listener of [...this.listeners]) this.guard(listener);
        for (const listener of [...this.commitListeners]) this.guard(() => listener(commit));
    }

    transact = async (transaction: GanttTransaction, options?: { signal?: AbortSignal }): Promise<GanttTransactionResult> => {
        const { controller, release } = linked(options?.signal, this.lifetime.signal);
        try {
            const prepared = await this.prepare(transaction, controller.signal, true);
            return 'outcome' in prepared ? prepared.outcome : this.finalize(prepared.prepared);
        } finally {
            release();
        }
    };

    preview = async (transaction: GanttTransaction, options?: { signal?: AbortSignal }): Promise<GanttResult<GanttPreview>> => {
        const { controller, release } = linked(options?.signal, this.lifetime.signal);
        try {
            const prepared = await this.prepare(transaction, controller.signal, false);
            if ('outcome' in prepared) {
                const status = prepared.outcome.status;
                return fail(status === 'stale' ? 'stale' : status === 'cancelled' ? 'cancelled' : 'conflict', prepared.outcome.diagnostics.length ? prepared.outcome.diagnostics : [info(`preview-${status}`, `The preview is ${status}.`)]);
            }
            const ready = prepared.prepared;
            let closed = false;
            const handle: GanttPreview = {
                cancel: () => {
                    closed = true;
                },
                commit: async () => {
                    if (closed || this.disposed) return result(ready.transaction, 'cancelled', this.contextOf(), [info('preview-closed', 'The preview was cancelled or the store disposed.')]);
                    closed = true;
                    return this.finalize(ready);
                },
                getProposal: () => ready.proposal
            };
            return ok(handle);
        } finally {
            release();
        }
    };

    private async history(direction: 'undo' | 'redo', options: { id: GanttId; origin?: GanttOrigin }): Promise<GanttTransactionResult> {
        const stack = direction === 'undo' ? this.undoStack : this.redoStack;
        const entry = stack.at(-1);
        const id = options.id;
        if (this.disposed) return this.rejected({ id }, [info('store-disposed', 'The store is disposed.', 'capability')], false);
        if (!entry) return result({ id }, 'noop', this.contextOf(), [info('history-empty', `There is nothing to ${direction}.`)]);
        const target = direction === 'undo' ? entry.before : entry.after;
        const transaction: GanttTransaction = { base: this.contextOf(), calculationPolicy: 'allow-conflicted', commands: [{ kind: 'replace-document', model: target as GanttModel }], id, origin: options.origin ?? { kind: direction } };
        return this.transact(transaction);
    }

    undo = (options: { id: GanttId; origin?: GanttOrigin }): Promise<GanttTransactionResult> => this.history('undo', { id: options.id, origin: { ...(options.origin ?? {}), kind: 'undo' } as GanttOrigin });
    redo = (options: { id: GanttId; origin?: GanttOrigin }): Promise<GanttTransactionResult> => this.history('redo', { id: options.id, origin: { ...(options.origin ?? {}), kind: 'redo' } as GanttOrigin });

    // ---- host decisions -------------------------------------------------------------------------------------------------------

    acknowledge = (value: GanttAcknowledgement): GanttTransactionResult => {
        const pending = this.pending;
        const context = this.contextOf();
        if (this.disposed) return this.rejected({ id: value?.transactionId }, [info('store-disposed', 'The store is disposed.', 'capability')], false);
        if (!pending || pending.prepared.transaction.id !== value.transactionId) {
            const known = this.receipts.get(value.transactionId);
            if (known) return result({ id: value.transactionId }, 'duplicate', context, [info('duplicate-transaction', `Transaction "${value.transactionId}" was already decided.`)]);
            return result({ id: value.transactionId }, 'stale', context, [diagnostic('stale-revision', 'No matching pending transaction exists.', { category: 'conflict' })]);
        }
        const { prepared } = pending;
        const matches = value.instanceId === this.instanceId && value.epoch === this.epoch && jsonEqual(value.base, prepared.source.context) && this.baseMatches(prepared.source.context);
        if (!matches) return result(prepared.transaction, 'stale', context, [diagnostic('stale-revision', 'The acknowledgement does not match a current proposal.', { category: 'conflict' })]);
        if (value.status === 'rejected') {
            this.pending = null;
            return this.rejected(prepared.transaction, value.diagnostics);
        }
        if (value.resultRevision !== prepared.source.revision + 1) return result(prepared.transaction, 'stale', context, [diagnostic('stale-revision', 'Acceptance requires exactly the next local revision.', { category: 'conflict' })]);
        this.pending = null;
        if (value.hostVersion) this.host = value.hostVersion;
        return this.commit(prepared);
    };

    cancel = (transactionId: GanttId): GanttTransactionResult => {
        const pending = this.pending;
        const context = this.contextOf();
        if (pending && pending.prepared.transaction.id === transactionId) {
            this.pending = null;
            const outcome = result(pending.prepared.transaction, 'cancelled', context, [info('transaction-cancelled', 'The transaction was cancelled.')]);
            this.remember(transactionId, outcome);
            return outcome;
        }
        if (this.receipts.has(transactionId)) return result({ id: transactionId }, 'duplicate', context, [info('duplicate-transaction', `Transaction "${transactionId}" was already decided.`)]);
        return result({ id: transactionId }, 'stale', context, [info('unknown-transaction', 'No pending transaction has this ID.')]);
    };

    // ---- saving and synchronizing ---------------------------------------------------------------------------------------------

    createSaveCheckpoint = (): GanttSaveCheckpoint => ({ context: this.contextOf(), epoch: this.epoch, id: newId(), instanceId: this.instanceId, model: this.model });

    acknowledgeSave = (checkpoint: GanttSaveCheckpoint, hostVersion?: { authority: string; token: string }): GanttResult<GanttVersionContext> => {
        if (this.disposed) return fail('disposed', [info('store-disposed', 'The store is disposed.', 'capability')]);
        if (checkpoint.instanceId !== this.instanceId || checkpoint.epoch !== this.epoch) return fail('stale', [diagnostic('stale-revision', 'The checkpoint does not belong to this store epoch.', { category: 'conflict' })]);
        if (checkpoint.context.editRevision < this.savedRevision) return fail('stale', [diagnostic('stale-revision', 'A newer save was already acknowledged.', { category: 'conflict' })]);
        const hostChanged = hostVersion !== undefined && !jsonEqual(hostVersion, this.host);
        const savedChanged = this.saved !== checkpoint.model || this.unsaved;
        this.unsaved = false;
        this.saved = checkpoint.model;
        this.savedRevision = checkpoint.context.editRevision;
        if (hostVersion) this.host = hostVersion;
        if (hostChanged || savedChanged) this.publish();
        return ok(this.contextOf());
    };

    synchronize = (options: { expected: { context: GanttVersionContext; epoch: number; instanceId: string }; hostVersion?: { authority: string; token: string }; model: Model; saved: boolean }): GanttResult<GanttVersionContext> => {
        if (this.disposed) return fail('disposed', [info('store-disposed', 'The store is disposed.', 'capability')]);
        const { expected } = options;
        if (expected.instanceId !== this.instanceId || expected.epoch !== this.epoch || !jsonEqual(expected.context, this.contextOf()))
            return fail('stale', [diagnostic('stale-revision', 'Synchronization requires complete current authority.', { category: 'conflict' })]);
        const built = buildModel(options.model, { materialize: false, previous: this.model });
        if (!built.model) return fail('invalid', built.diagnostics);
        if (this.options.calculation.kind === 'project') {
            const projectId = this.options.calculation.projectId;
            if (!built.model.projects.some(({ id }) => id === projectId)) return fail('invalid', [diagnostic('invalid-reference', `Project "${projectId}" does not exist.`, { path: '$.projects' })]);
        }
        const model = deepFreeze(built.model);
        if (this.pending) {
            const outcome = result(this.pending.prepared.transaction, 'cancelled', this.contextOf(), [info('transaction-cancelled', 'The transaction was cancelled by a synchronization.')]);
            this.remember(this.pending.prepared.transaction.id, outcome);
            this.pending = null;
        }
        this.model = model;
        this.schedule = null;
        this.epoch++;
        this.undoStack = [];
        this.redoStack = [];
        this.inflight = null;
        if (options.hostVersion) this.host = options.hostVersion;
        this.saved = model;
        this.savedRevision = model.editRevision;
        // Content that the host reports as unsaved stays dirty until a save is acknowledged.
        this.unsaved = !options.saved;
        this.publish();
        return ok(this.contextOf());
    };

    // ---- lifetime -------------------------------------------------------------------------------------------------------------

    dispose = (): void => {
        if (this.disposed) return;
        this.disposed = true;
        this.lifetime.abort();
        if (this.pending) {
            const outcome = result(this.pending.prepared.transaction, 'cancelled', this.contextOf(), [info('transaction-cancelled', 'The store was disposed.')]);
            this.remember(this.pending.prepared.transaction.id, outcome);
            this.pending = null;
        }
        this.publish();
        this.listeners.clear();
        this.commitListeners.clear();
        this.proposalListeners.clear();
    };
}

/** The wall-clock instant as the store records capture times. */
export const nowInstant = (): string => formatInstant(Date.now());

export { decimalToMilliseconds };
