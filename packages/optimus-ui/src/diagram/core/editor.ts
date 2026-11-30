/**
 * The node editor: move, resize, rotate, align, distribute, order, duplicate and delete under the editing policy. `availability` answers
 * eligibility only; `execute` plans against the current scene and commits one atomic transaction. `begin`/`update`/`finish` run the same
 * planning through a transient preview, which is how pointer gestures get their one-gesture-one-undo behavior.
 *
 * @module diagram/core/editor
 */
import type {
    DiagramEditAvailability,
    DiagramEditCommand,
    DiagramEditConstraints,
    DiagramEditingOptions,
    DiagramEditor,
    DiagramEditResult,
    DiagramNodePreview,
    DiagramNotationModule,
    DiagramOrigin,
    DiagramPatch,
    DiagramSceneCache,
    DiagramSceneNode,
    DiagramShortcut,
    DiagramStore,
    DiagramStoreDiagnostic
} from '@openng/optimus-ui/types/diagram';
import { createEditPolicy } from './editor-policy';
import { geometryCommands, geometryPreviews, planAlign, planDelete, planDistribute, planMove, planOrder, planResize, planRotate, selectionRoots, type GeometryPlan, type PlanContext } from './editor-plan';
import { planDiagramDuplicate } from './clipboard';
import { AVAILABLE, asEditResult, combineAvailability, denied, diag, Emitter, rejection, resultOf } from './session-support';

export interface EditorDeps {
    store: DiagramStore;
    getScene: () => DiagramSceneCache;
    getSelection: () => readonly string[];
    /** Receives the transient frames of a running gesture, or null when it ended. */
    setPreviews: (previews: ReadonlyMap<string, DiagramNodePreview> | null) => void;
    nextId: (kind: string) => string;
    origin: () => DiagramOrigin;
    options?: DiagramEditingOptions;
    notationModules?: readonly DiagramNotationModule[];
    /** Called with the IDs a successful duplicate created. */
    onCreated?: (ids: readonly string[]) => void;
    /** Called with every settled result the editor produced. */
    onResult?: (result: DiagramEditResult, command: DiagramEditCommand | null) => void;
}

const GEOMETRY_KINDS = new Set<DiagramEditCommand['kind']>(['move', 'resize', 'rotate', 'align', 'distribute']);

/** The policy flag each command is checked against. */
const FLAGS: Readonly<Record<DiagramEditCommand['kind'], keyof DiagramEditConstraints>> = { move: 'move', resize: 'resize', rotate: 'rotate', align: 'move', distribute: 'move', order: 'order', duplicate: 'duplicate', delete: 'delete' };

export interface DiagramEditorInternal extends DiagramEditor {
    readonly policy: ReturnType<typeof createEditPolicy>;
    /** Plans a geometry command against the current scene without touching the preview. */
    plan(command: DiagramEditCommand, ids?: readonly string[]): GeometryPlan;
}

export function createDiagramEditor(deps: EditorDeps): DiagramEditorInternal {
    const { store } = deps;
    const policy = createEditPolicy(store, deps.options);
    const policyListeners = new Emitter<void>();
    let configuredShortcuts: readonly DiagramShortcut[] | undefined = deps.options?.shortcuts;
    let disposed = false;
    // `roots` is the geometry the gesture started from: planning always works from it, never from the scene a preview has already moved.
    let running: { ids: readonly string[]; roots: readonly DiagramSceneNode[]; command: DiagramEditCommand; plan: Extract<GeometryPlan, { ok: true }> | null; revision: number } | null = null;

    const context = (): PlanContext => ({ model: store.getSnapshot(), scene: deps.getScene(), policy });
    const idsOf = (ids?: readonly string[]) => ids ?? deps.getSelection();
    const settle = (result: DiagramEditResult, command: DiagramEditCommand | null) => {
        deps.onResult?.(result, command);

        return result;
    };

    const roots = (ids: readonly string[]): DiagramSceneNode[] => selectionRoots(deps.getScene(), ids, store.getSnapshot());

    const plan = (command: DiagramEditCommand, ids?: readonly string[], preset?: readonly DiagramSceneNode[]): GeometryPlan => {
        const r = preset ?? roots(idsOf(ids));
        const ctx = context();

        if (!r.length) return { ok: false, diagnostics: [diag('invalid-command', '/ids', 'No visible node is selected.')] };

        switch (command.kind) {
            case 'move':
                return planMove(ctx, r, command.delta);
            case 'resize':
                return planResize(ctx, r, command);
            case 'rotate':
                return planRotate(ctx, r, command);
            case 'align':
                return planAlign(ctx, r, command);
            case 'distribute':
                return planDistribute(ctx, r, command);
            default:
                return { ok: false, diagnostics: [diag('invalid-command', '/command', 'The command is not a geometry command.')] };
        }
    };

    const availability = (command: DiagramEditCommand, ids?: readonly string[]): DiagramEditAvailability => {
        if (disposed) return denied(diag('disposed', '', 'The editor is disposed.'));

        const chosen = idsOf(ids);
        const base = policy.base();

        if (!base.available) return base;

        if (!chosen.length) return denied(diag('invalid-command', '/ids', 'Nothing is selected.'));

        const flag = FLAGS[command.kind];

        if (!flag) return denied(diag('invalid-command', '/command', 'The command is not known.'));

        if (GEOMETRY_KINDS.has(command.kind)) {
            const r = roots(chosen);

            if (!r.length) return denied(diag('invalid-command', '/ids', 'No visible node is selected.'));

            if (command.kind === 'align' && r.length < 2) return denied(diag('invalid-command', '/ids', 'Aligning needs at least two independent nodes.'));

            if (command.kind === 'distribute' && r.length < 3) return denied(diag('invalid-command', '/ids', 'Distributing needs at least three independent nodes.'));

            const attached = store.getSnapshot().nodes.filter((n) => n.attachment && r.some((x) => x.id === n.id));

            if (attached.length) return denied(attached.map((n) => diag('invalid-command', `/${n.id}`, 'An attached node is positioned by its host.')));

            return policy.records(
                r.map((n) => n.id),
                flag,
                { descendants: true }
            );
        }

        const model = store.getSnapshot();
        const known = chosen.filter((id) => model.nodes.some((n) => n.id === id) || model.connectors.some((c) => c.id === id));

        if (!known.length) return denied(diag('invalid-reference', '/ids', 'The selection holds no known record.'));

        const owned = policy.records(known, flag, { descendants: true });

        if (command.kind === 'duplicate' && owned.available) {
            // A copy lands in the layer of its source, so that layer has to accept new records.
            const layers = new Set([...model.nodes, ...model.connectors].filter((r) => known.includes(r.id)).map((r) => r.layerId));

            return combineAvailability(...[...layers].map((l) => policy.layer(l, 'receive a copy')));
        }

        return owned;
    };

    const transact = (commands: Parameters<DiagramStore['transact']>[0]['commands'], createdIds?: readonly string[]) => {
        const result = store.transact({ id: deps.nextId('tx'), origin: deps.origin(), commands });

        return asEditResult(result, result.status === 'committed' ? createdIds : undefined);
    };

    const clearPreview = () => {
        if (!running) return;

        running = null;
        deps.setPreviews(null);
    };

    const editor: DiagramEditorInternal = {
        policy,
        plan,

        get active() {
            return running !== null;
        },
        get activeIds() {
            return running?.ids ?? [];
        },
        get readOnly() {
            return policy.readOnly;
        },
        get shortcuts() {
            return configuredShortcuts;
        },

        configure(options) {
            // A policy change under a running gesture would let it commit what is no longer allowed.
            if (running) editor.cancel();

            policy.configure(options);
            configuredShortcuts = options.shortcuts;
            policyListeners.emit();
        },

        selectionGeometry: (ids) => roots(idsOf(ids)),
        availability,

        execute(command, ids) {
            const id = deps.nextId('tx');
            const blocked = availability(command, ids);

            if (!blocked.available) return settle(rejection(id, store.revision, blocked.diagnostics), command);

            if (running) editor.cancel();

            const chosen = idsOf(ids);
            const model = store.getSnapshot();

            if (GEOMETRY_KINDS.has(command.kind)) {
                const planned = plan(command, chosen);

                if (planned.ok === false) return settle(rejection(id, store.revision, planned.diagnostics), command);

                const commands = geometryCommands(model, planned);

                return settle(commands.length ? transact(commands) : resultOf('noop', id, store.revision), command);
            }

            if (command.kind === 'order') {
                const commands = planOrder(model, chosen, command.direction, { nodes: store.getOrder('nodes'), connectors: store.getOrder('connectors') });

                return settle(commands.length ? transact(commands) : resultOf('noop', id, store.revision), command);
            }

            if (command.kind === 'delete') {
                const removal = planDelete(model, chosen);

                if (!removal.commands.length) return settle(resultOf('noop', id, store.revision), command);

                // The cascade can reach records the user did not select, so the whole closure is checked.
                const closure = policy.records([...removal.nodeIds, ...removal.connectorIds], 'delete');

                if (!closure.available) return settle(rejection(id, store.revision, closure.diagnostics), command);

                return settle(transact(removal.commands), command);
            }

            // duplicate
            const duplicated = planDiagramDuplicate(model, chosen, { offset: (command as Extract<DiagramEditCommand, { kind: 'duplicate' }>).offset, notationModules: deps.notationModules });

            if (duplicated.ok === false) return settle(rejection(id, store.revision, duplicated.diagnostics), command);

            const result = transact(duplicated.commands, duplicated.createdIds);

            if (result.status === 'committed') deps.onCreated?.(duplicated.selectedIds);

            return settle(result, command);
        },

        begin(command, ids) {
            const id = deps.nextId('preview');

            if (!GEOMETRY_KINDS.has(command.kind)) return rejection(id, store.revision, diag('invalid-command', '/command', 'Only geometry commands can be previewed.'));

            if (running) editor.cancel();

            const blocked = availability(command, ids);

            if (!blocked.available) return settle(rejection(id, store.revision, blocked.diagnostics), command);

            const planned = plan(command, ids);

            if (planned.ok === false) return settle(rejection(id, store.revision, planned.diagnostics), command);

            running = { ids: roots(idsOf(ids)).map((n) => n.id), roots: roots(idsOf(ids)), command, plan: planned, revision: store.revision };
            deps.setPreviews(geometryPreviews(planned));

            return resultOf('pending', id, store.revision);
        },

        update(command) {
            const id = deps.nextId('preview');

            if (!running) return rejection(id, store.revision, diag('invalid-command', '', 'No edit is running.'));

            if (!GEOMETRY_KINDS.has(command.kind)) return rejection(id, store.revision, diag('invalid-command', '/command', 'Only geometry commands can be previewed.'));

            const planned = plan(command, running.ids, running.roots);

            // An invalid frame keeps the last valid preview, so a drag never flashes an impossible state.
            if (planned.ok === false) return rejection(id, store.revision, planned.diagnostics);

            running = { ...running, command, plan: planned };
            deps.setPreviews(geometryPreviews(planned));

            return resultOf('pending', id, store.revision);
        },

        finish() {
            const id = deps.nextId('tx');

            if (!running) return rejection(id, store.revision, diag('invalid-command', '', 'No edit is running.'));

            const { plan: last, command, revision, ids } = running;

            clearPreview();

            if (store.revision !== revision) return settle(resultOf('stale', id, store.revision, [diag('stale-revision', '', 'The model changed during the gesture.')]), command);

            const again = availability(command, ids);

            if (!again.available) return settle(rejection(id, store.revision, again.diagnostics), command);

            const commands = last ? geometryCommands(store.getSnapshot(), last) : [];

            return settle(commands.length ? transact(commands) : resultOf('noop', id, store.revision), command);
        },

        cancel() {
            if (!running) return undefined;

            const { command } = running;

            clearPreview();

            return settle(resultOf('cancelled', deps.nextId('preview'), store.revision), command);
        },

        historyAvailability(direction) {
            if (policy.readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

            if (direction === 'undo' ? !store.canUndo : !store.canRedo) return denied(diag('history-unavailable', '', `There is nothing to ${direction}.`));

            return policy.patches(store.inspectHistory(direction));
        },

        connectionPermission: (ids, operation) => combineAvailability(policy.base(), policy.records(ids, operation)),

        creationAvailability(layerId, parentId) {
            const base = policy.base();

            if (!base.available) return base;

            return combineAvailability(policy.layer(layerId, 'add'), parentId ? policy.records([parentId], 'structure') : AVAILABLE);
        },

        permission: (ids, operation) => policy.records(ids, operation),

        patchAvailability: (patches: readonly DiagramPatch[]) => policy.patches(patches),

        invalidateHistory() {
            policyListeners.emit();
        },

        subscribePolicyChanges: (listener) => policyListeners.subscribe(listener),

        dispose() {
            if (disposed) return;

            clearPreview();
            disposed = true;
            policyListeners.clear();
        }
    };

    return editor;
}

export type { DiagramStoreDiagnostic };
