/**
 * The content editor: label and `data` edits of a node or connector. One draft at a time lives in the session; committing it is one
 * transaction, so typing into a field is a draft and leaving the field is one undo step.
 *
 * @module diagram/core/editor-content
 */
import type {
    DiagramCommand,
    DiagramConnectorRecord,
    DiagramContentCommand,
    DiagramContentEditor,
    DiagramContentState,
    DiagramEditAvailability,
    DiagramNodeRecord,
    DiagramOrigin,
    DiagramReadonly,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import type { EditPolicy } from './editor-policy';
import { AVAILABLE, combineAvailability, denied, diag, Emitter, freeze } from './session-support';

export interface ContentEditorDeps {
    store: DiagramStore;
    policy: EditPolicy;
    nextId: (kind: string) => string;
    origin: () => DiagramOrigin;
}

type Owner = DiagramReadonly<DiagramNodeRecord> | DiagramReadonly<DiagramConnectorRecord>;

export function createDiagramContentEditor(deps: ContentEditorDeps): DiagramContentEditor {
    const { store, policy } = deps;
    const emitter = new Emitter<DiagramReadonly<DiagramContentState>>();
    let state: DiagramReadonly<DiagramContentState> = freeze({ status: 'idle', command: null, diagnostics: [], result: null } as DiagramContentState);
    let draft: { id: string; ownerId: string } | null = null;
    let stopWatching: (() => void) | undefined;
    let disposed = false;

    const set = (next: DiagramContentState) => {
        state = freeze(next);
        emitter.emit(state);

        return state;
    };

    const ownerOf = (id: string): { collection: 'nodes' | 'connectors'; record: Owner } | undefined => {
        const node = store.getRecord('nodes', id);

        if (node) return { collection: 'nodes', record: node };

        const connector = store.getRecord('connectors', id);

        return connector ? { collection: 'connectors', record: connector } : undefined;
    };

    const plan = (command: DiagramContentCommand): { ok: true; commands: DiagramCommand[] } | { ok: false; diagnostics: DiagramStoreDiagnostic[] } => {
        const owner = ownerOf((command as { ownerId?: string })?.ownerId ?? '');

        if (!owner) return { ok: false, diagnostics: [diag('invalid-reference', '/ownerId', 'The owner does not exist.')] };

        const id = owner.record.id;

        if (command.kind === 'label') {
            const label = command.label;

            if (!label || typeof label.id !== 'string' || typeof label.text !== 'string') return { ok: false, diagnostics: [diag('invalid-command', '/label', 'A label needs an ID and text.')] };

            const exists = owner.record.labels.some((l) => l.id === label.id);
            const labels = exists ? owner.record.labels.map((l) => (l.id === label.id ? label : l)) : [...owner.record.labels, label];

            return { ok: true, commands: [{ kind: 'update', collection: owner.collection, id, changes: { labels } as never }] };
        }

        if (command.kind === 'remove-label') {
            if (!owner.record.labels.some((l) => l.id === command.labelId)) return { ok: false, diagnostics: [diag('invalid-reference', '/labelId', 'The label does not exist.')] };

            return { ok: true, commands: [{ kind: 'update', collection: owner.collection, id, changes: { labels: owner.record.labels.filter((l) => l.id !== command.labelId) } as never }] };
        }

        if (command.kind === 'data') {
            if (!command.changes || typeof command.changes !== 'object' || Array.isArray(command.changes)) return { ok: false, diagnostics: [diag('invalid-command', '/changes', 'The changes must be an object.')] };

            return { ok: true, commands: [{ kind: 'update', collection: owner.collection, id, changes: { data: { ...(owner.record.data ?? {}), ...command.changes } } as never }] };
        }

        return { ok: false, diagnostics: [diag('invalid-command', '/kind', 'The content command is not known.')] };
    };

    const check = (command: DiagramContentCommand): { availability: DiagramEditAvailability; commands: DiagramCommand[] } => {
        if (disposed) return { availability: denied(diag('disposed', '', 'The content editor is disposed.')), commands: [] };

        const base = policy.base();

        if (!base.available) return { availability: base, commands: [] };

        const planned = plan(command);

        if (planned.ok === false) return { availability: denied(planned.diagnostics), commands: [] };

        const ownerId = (command as { ownerId: string }).ownerId;
        const permitted = policy.records([ownerId], command.kind === 'data' ? 'content' : 'labels');
        const validation = store.validateCommands(planned.commands);

        return { availability: combineAvailability(permitted, validation.length ? denied([...validation]) : AVAILABLE), commands: planned.commands };
    };

    const endDraft = () => {
        stopWatching?.();
        stopWatching = undefined;
        draft = null;
    };

    const editor: DiagramContentEditor = {
        get draftId() {
            return draft?.id ?? null;
        },
        get active() {
            return draft !== null;
        },
        get ownerId() {
            return draft?.ownerId ?? null;
        },

        getSnapshot: () => state,
        subscribe: (listener) => emitter.subscribe(listener),
        availability: (command) => check(command).availability,

        begin(command) {
            if (draft) editor.cancel();

            const { availability } = check(command);

            if (!availability.available) return set({ status: 'rejected', command: freeze(structuredClone(command)) as never, diagnostics: availability.diagnostics, result: null });

            const ownerId = (command as { ownerId: string }).ownerId;

            draft = { id: `${ownerId}:${command.kind === 'label' ? command.label.id : command.kind === 'remove-label' ? command.labelId : 'data'}`, ownerId };
            // A removed owner makes the draft stale instead of letting it write into nothing.
            stopWatching = store.subscribeEntity(ownerId, (record) => {
                if (!record && draft?.ownerId === ownerId) {
                    endDraft();
                    set({ status: 'stale', command: null, diagnostics: [diag('stale-revision', '', 'The owner was removed while the draft was open.')], result: null });
                }
            });

            return set({ status: 'editing', command: freeze(structuredClone(command)) as never, diagnostics: [], result: null });
        },

        update(command) {
            if (!draft) return set({ status: 'rejected', command: null, diagnostics: [diag('invalid-command', '', 'No content draft is open.')], result: null });

            if ((command as { ownerId?: string }).ownerId !== draft.ownerId) return set({ status: 'rejected', command: state.command as never, diagnostics: [diag('invalid-command', '/ownerId', 'A draft belongs to one owner.')], result: null });

            return set({ status: 'editing', command: freeze(structuredClone(command)) as never, diagnostics: [], result: null });
        },

        finish() {
            if (!draft || !state.command) return set({ status: 'rejected', command: null, diagnostics: [diag('invalid-command', '', 'No content draft is open.')], result: null });

            const command = state.command as DiagramContentCommand;

            endDraft();

            const { availability, commands } = check(command);

            if (!availability.available) return set({ status: 'rejected', command: state.command, diagnostics: availability.diagnostics, result: null });

            const result: DiagramTransactionResult = store.transact({ id: deps.nextId('tx'), origin: deps.origin(), commands });
            const status = result.status === 'committed' || result.status === 'noop' ? 'committed' : result.status === 'pending' ? 'pending' : result.status === 'stale' ? 'stale' : 'rejected';

            return set({ status, command: state.command, diagnostics: result.diagnostics, result });
        },

        execute(command) {
            editor.begin(command);

            return state.status === 'editing' ? editor.finish() : state;
        },

        cancel() {
            if (!draft) return state;

            endDraft();

            return set({ status: 'cancelled', command: null, diagnostics: [], result: null });
        },

        historyAvailability(direction) {
            if (policy.readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

            return policy.patches(store.inspectHistory(direction));
        },

        dispose() {
            if (disposed) return;

            endDraft();
            disposed = true;
            emitter.clear();
        }
    };

    return editor;
}
