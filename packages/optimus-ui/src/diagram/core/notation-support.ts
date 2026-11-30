/**
 * Shared building blocks of the semantic notation profiles (UML Class, ER, Activity, Sequence): reading and writing the versioned
 * `extensions.primeuiNotation` envelope, strict object checks for validators, and the editor base that routes every semantic edit through
 * the policy-aware connection editor of the session.
 *
 * @module diagram/core/notation-support
 */
import type {
    DiagramCommand,
    DiagramConnectionState,
    DiagramDiagnostic,
    DiagramJsonValue,
    DiagramModel,
    DiagramNotationEnvelope,
    DiagramReadonly,
    DiagramRecord,
    DiagramSession,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { isValidDiagramId } from './ids';

/** The outcome of a semantic edit: a transaction (store writes) or a connection state (edits that may need approval). */
export type DiagramNotationOutcome = DiagramTransactionResult | DiagramReadonly<DiagramConnectionState>;

/** The extension key every notation writes its envelope under. */
export const NOTATION_EXTENSION = 'primeuiNotation';

/** One validation finding: a JSON Pointer relative to the record and a message that never echoes model values. */
export interface NotationIssue {
    path: string;
    message: string;
}

/** Whether `value` is a plain JSON object. */
export function isRecordObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A detached deep copy of JSON data. */
export function cloneNotationData<T>(value: T): T {
    return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

/** The envelope of a record, whichever module owns it. */
export function notationEnvelopeOf(record: DiagramReadonly<DiagramRecord>): DiagramReadonly<DiagramNotationEnvelope> | undefined {
    const extension = (record as { extensions?: Record<string, unknown> }).extensions?.[NOTATION_EXTENSION];

    return isRecordObject(extension) ? (extension as unknown as DiagramReadonly<DiagramNotationEnvelope>) : undefined;
}

/** A version-`version` envelope of `moduleId` that carries `data`. */
export function createNotationEnvelope(moduleId: string, version: number, data: DiagramReadonly<unknown>): DiagramJsonValue {
    return { module: moduleId, version, data: cloneNotationData(data) as DiagramJsonValue };
}

/** The data of a supported, resolved envelope of `moduleId`, or `undefined` when the record has none or it is not usable. */
export function readNotationData(record: DiagramReadonly<DiagramRecord>, moduleId: string, version = 1): DiagramReadonly<Record<string, unknown>> | undefined {
    const envelope = notationEnvelopeOf(record);

    if (!envelope || envelope.module !== moduleId || envelope.version !== version || envelope.unresolved === true || !isRecordObject(envelope.data)) return undefined;

    return envelope.data as DiagramReadonly<Record<string, unknown>>;
}

/** Whether a record carries an envelope of `moduleId`, usable or not. */
export function ownsNotation(record: DiagramReadonly<DiagramRecord>, moduleId: string): boolean {
    return notationEnvelopeOf(record)?.module === moduleId;
}

/** Collects the findings of one validator pass. */
export class NotationIssues {
    readonly list: NotationIssue[] = [];

    add(path: string, message: string): void {
        this.list.push({ path, message });
    }

    /** Reports every key of `value` that is not in `allowed`, and every `required` key that is missing. */
    shape(value: unknown, path: string, allowed: readonly string[], required: readonly string[] = []): value is Record<string, unknown> {
        if (!isRecordObject(value)) {
            this.add(path, 'Must be an object.');

            return false;
        }

        for (const key of Object.keys(value)) if (!allowed.includes(key)) this.add(`${path}/${key}`, 'The property is not part of this profile.');

        for (const key of required) if (!(key in value)) this.add(`${path}/${key}`, 'The property is required.');

        return true;
    }

    id(value: unknown, path: string): value is string {
        if (isValidDiagramId(value)) return true;

        this.add(path, 'Must be a valid ID.');

        return false;
    }

    /** A string of at most `max` characters; an empty one is allowed unless `nonEmpty`. */
    text(value: unknown, path: string, max: number, nonEmpty = false): value is string {
        if (typeof value !== 'string') {
            this.add(path, 'Must be a string.');

            return false;
        }

        if (value.length > max) this.add(path, `Must be at most ${max} characters.`);

        if (nonEmpty && !value) this.add(path, 'Must not be empty.');

        return true;
    }

    oneOf<T extends string>(value: unknown, path: string, options: readonly T[]): value is T {
        if (typeof value === 'string' && (options as readonly string[]).includes(value)) return true;

        this.add(path, `Must be one of: ${options.join(', ')}.`);

        return false;
    }

    bool(value: unknown, path: string): value is boolean {
        if (typeof value === 'boolean') return true;

        this.add(path, 'Must be a boolean.');

        return false;
    }

    array(value: unknown, path: string, max: number): value is unknown[] {
        if (!Array.isArray(value)) {
            this.add(path, 'Must be an array.');

            return false;
        }

        if (value.length > max) this.add(path, `Must have at most ${max} items.`);

        return true;
    }

    /** Reports an ID that is already in `seen`, and adds it. */
    unique(seen: Set<string>, value: string, path: string): void {
        if (seen.has(value)) this.add(path, 'The ID is already used in this record.');
        else seen.add(value);
    }
}

/** A `notation-error` diagnostic located at `path` (a JSON Pointer from the model root). */
export function notationDiagnostic(path: string, message: string): DiagramDiagnostic {
    return { code: 'notation-error', path, message };
}

/** Turns the findings of one record into diagnostics under `/nodes/<i>` or `/connectors/<i>`. */
export function issuesToDiagnostics(base: string, issues: readonly NotationIssue[]): DiagramDiagnostic[] {
    return issues.map((issue) => notationDiagnostic(base + issue.path, issue.message));
}

/** Every node and connector of the model with the pointer of its record. */
export function notationRecords(model: DiagramReadonly<DiagramModel>): { kind: 'node' | 'connector'; record: DiagramReadonly<DiagramRecord>; pointer: string }[] {
    return [
        ...model.nodes.map((record, i) => ({ kind: 'node' as const, record: record as DiagramReadonly<DiagramRecord>, pointer: `/nodes/${i}` })),
        ...model.connectors.map((record, i) => ({ kind: 'connector' as const, record: record as DiagramReadonly<DiagramRecord>, pointer: `/connectors/${i}` }))
    ];
}

/** Whether two JSON values are deeply equal, ignoring key order. */
export function jsonEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;

    if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;

    if (Array.isArray(a) !== Array.isArray(b)) return false;

    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => jsonEqual(item, b[i]));

    const left = a as Record<string, unknown>;
    const right = b as Record<string, unknown>;
    const keys = Object.keys(left).filter((k) => left[k] !== undefined);

    return keys.length === Object.keys(right).filter((k) => right[k] !== undefined).length && keys.every((k) => jsonEqual(left[k], right[k]));
}

/** The first message of an outcome that did not commit, for a status line; `undefined` for a committed or empty outcome. */
export function notationOutcomeMessage(outcome: DiagramNotationOutcome | undefined): string | undefined {
    if (!outcome) return undefined;

    const result: DiagramTransactionResult | null = 'transactionId' in outcome ? outcome : (outcome as DiagramReadonly<DiagramConnectionState>).result;
    const diagnostics: readonly DiagramStoreDiagnostic[] = result?.diagnostics.length ? result.diagnostics : 'diagnostics' in outcome ? (outcome.diagnostics as readonly DiagramStoreDiagnostic[]) : [];

    return diagnostics[0]?.message;
}

/** The settled transaction of an outcome, when there is one. */
export function notationOutcomeResult(outcome: DiagramNotationOutcome | undefined): DiagramTransactionResult | null {
    if (!outcome) return null;

    return 'transactionId' in outcome ? outcome : ((outcome as DiagramReadonly<DiagramConnectionState>).result as DiagramTransactionResult | null);
}

/** A short sentence for a status line that says what happened to an edit. */
export function describeNotationOutcome(outcome: DiagramNotationOutcome | undefined, saved = 'Saved.'): string {
    if (!outcome) return 'Nothing to do.';

    const state = 'transactionId' in outcome ? undefined : (outcome as DiagramReadonly<DiagramConnectionState>);
    const result = notationOutcomeResult(outcome);
    const message = notationOutcomeMessage(outcome);

    if (state?.status === 'pending-approval' || state?.status === 'pending-store' || result?.status === 'pending') return 'Pending: the owner of the proposal has not settled it, nothing is saved yet.';

    if (state?.status === 'cancelled' || result?.status === 'cancelled') return 'Cancelled: nothing changed.';

    if (state?.status === 'stale' || result?.status === 'stale') return 'Stale: the model changed first, nothing changed.';

    if (result?.status === 'noop') return 'No change.';

    if (result?.status === 'committed') return saved;

    return message ? `Rejected: ${message}` : 'Rejected: the model is unchanged.';
}

/** Whether an outcome committed. */
export function notationCommitted(outcome: DiagramNotationOutcome | undefined): boolean {
    return notationOutcomeResult(outcome)?.status === 'committed';
}

/**
 * The write path of a semantic editor. Every edit becomes one `notation` connection command, so it uses the policy, approval and history of
 * the session and commits or is rejected as a whole.
 */
export class DiagramNotationEditorBase {
    constructor(
        readonly store: DiagramStore,
        readonly session: DiagramSession,
        protected readonly moduleId: string
    ) {}

    /** Runs store commands as one atomic edit of this module. */
    protected apply(commands: DiagramCommand[]): DiagramReadonly<DiagramConnectionState> {
        return this.session.connections.execute({ kind: 'notation', moduleId: this.moduleId, commands });
    }

    /** Runs store commands and answers the transaction, for editors that do not involve approval. */
    protected transact(commands: DiagramCommand[]): DiagramTransactionResult {
        const state = this.apply(commands);

        return (state.result as DiagramTransactionResult | null) ?? { status: 'rejected', transactionId: '', revision: this.store.revision, diagnostics: state.diagnostics };
    }
}
