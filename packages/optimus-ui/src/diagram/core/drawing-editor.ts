/**
 * The drawing editor: creation of one node by a pointer gesture or an explicit request. A gesture previews as transient state that never
 * touches the store; finishing validates again against the shared policy and commits one transaction. Pointer points are world
 * coordinates and become bounds in the local space of the owner, rotation included. Explicit requests give those local bounds directly.
 *
 * @module diagram/core/drawing-editor
 */
import type {
    DiagramBounds,
    DiagramDrawingEditor,
    DiagramDrawingSpec,
    DiagramDrawingState,
    DiagramEditAvailability,
    DiagramEditResult,
    DiagramMatrix,
    DiagramNodeRecord,
    DiagramOrigin,
    DiagramPoint,
    DiagramReadonly,
    DiagramSceneCache,
    DiagramStore,
    DiagramStoreDiagnostic
} from '@openng/optimus-ui/types/diagram';
import type { EditPolicy } from './editor-policy';
import { applyMatrix, IDENTITY_MATRIX, invertMatrix, normalizeBounds } from './geometry';
import { isValidDiagramId } from './ids';
import { AVAILABLE, denied, diag, Emitter, freeze, isFiniteNumber, rejection, resultOf } from './session-support';

export interface DrawingEditorDeps {
    store: DiagramStore;
    getScene: () => DiagramSceneCache;
    policy: EditPolicy;
    getPageId: () => string;
    /** The shared policy of a new node body in a layer, with an optional owner. */
    creationAvailability: (layerId: string, parentId?: string) => DiagramEditAvailability;
    nextId: (kind: string) => string;
    origin: () => DiagramOrigin;
    /** Called with the IDs of a committed node. */
    onCreated?: (ids: readonly string[]) => void;
    onResult?: (result: DiagramEditResult) => void;
}

type Plan = { ok: true; node: DiagramNodeRecord } | { ok: false; diagnostics: DiagramStoreDiagnostic[] };

const fail = (path: string, message: string, code: DiagramStoreDiagnostic['code'] = 'invalid-command'): Plan => ({ ok: false, diagnostics: [diag(code, path, message)] });

const IDLE: DiagramReadonly<DiagramDrawingState> = freeze({ status: 'idle', node: null, reason: '' } as DiagramDrawingState);

/** The default size used to ask whether a spec can be created at all, before the pointer gave a size. */
const PROBE: DiagramBounds = { x: 0, y: 0, width: 1, height: 1 };

export function createDiagramDrawingEditor(deps: DrawingEditorDeps): DiagramDrawingEditor {
    const { store, policy } = deps;
    const emitter = new Emitter<void>();
    let state: DiagramReadonly<DiagramDrawingState> = IDLE;
    let running: { spec: DiagramDrawingSpec; start: DiagramPoint; token: string; last: DiagramNodeRecord | null; space: DiagramMatrix } | null = null;
    let pendingId: string | null = null;
    let disposed = false;

    const setState = (next: DiagramDrawingState) => {
        state = freeze({ ...next });
        emitter.emit();
    };

    const spaceOf = (parentId: string | undefined): DiagramMatrix => (parentId ? (deps.getScene().nodes.get(parentId)?.transform ?? IDENTITY_MATRIX) : IDENTITY_MATRIX);

    const validSpec = (spec: DiagramDrawingSpec): Plan | null => {
        if (!spec || typeof spec !== 'object') return fail('/spec', 'The drawing request is missing.');

        if (typeof spec.type !== 'string' || !spec.type.trim()) return fail('/spec/type', 'The drawing needs a node type.');

        if (typeof spec.layerId !== 'string' || !spec.layerId) return fail('/spec/layerId', 'The drawing needs a destination layer.', 'invalid-reference');

        if (spec.id !== undefined && (!isValidDiagramId(spec.id) || store.getEntity(spec.id))) return fail('/spec/id', 'The identity is invalid or already in use.', 'duplicate-id');

        return null;
    };

    /** Everything about the destination that does not depend on the size: layer, owner, collapse and phase. */
    const destination = (spec: DiagramDrawingSpec): { ok: true; pageId: string } | { ok: false; diagnostics: DiagramStoreDiagnostic[] } => {
        const model = store.getSnapshot();
        const layer = model.layers.find((l) => l.id === spec.layerId);

        if (!layer) return { ok: false, diagnostics: [diag('invalid-reference', '/spec/layerId', 'The layer does not exist.')] };

        if (layer.pageId !== deps.getPageId()) return { ok: false, diagnostics: [diag('invalid-reference', '/spec/layerId', 'The layer belongs to another page.')] };

        if (spec.parentId === undefined) {
            if (spec.phaseId !== undefined) return { ok: false, diagnostics: [diag('invalid-command', '/spec/phaseId', 'A phase needs an owner that supports phases.')] };

            return { ok: true, pageId: layer.pageId };
        }

        const parent = model.nodes.find((n) => n.id === spec.parentId);

        if (!parent) return { ok: false, diagnostics: [diag('invalid-reference', '/spec/parentId', 'The owner does not exist.')] };

        if (parent.pageId !== layer.pageId || parent.layerId !== layer.id) return { ok: false, diagnostics: [diag('invalid-command', '/spec/parentId', 'The owner is not on the destination layer.')] };

        if (!parent.container || parent.frame) return { ok: false, diagnostics: [diag('invalid-command', '/spec/parentId', 'The owner is not a container.')] };

        const container = parent.container as { collapsed?: boolean };

        if (container.collapsed) return { ok: false, diagnostics: [diag('invalid-command', '/spec/parentId', 'The owner is collapsed. Expand it first.')] };

        // A collapsed ancestor hides the owner too.
        for (let p = parent.parentId; p !== undefined; p = model.nodes.find((n) => n.id === p)?.parentId) {
            const owner = model.nodes.find((n) => n.id === p);

            if ((owner?.container as { collapsed?: boolean } | undefined)?.collapsed) return { ok: false, diagnostics: [diag('invalid-command', '/spec/parentId', 'An ancestor of the owner is collapsed. Expand it first.')] };
        }

        if (spec.phaseId !== undefined) {
            const pool = (parent as { pool?: { phases?: readonly { id: string }[] } }).pool;
            const owner = (parent as { laneOf?: string }).laneOf !== undefined ? model.nodes.find((n) => n.id === (parent as { laneOf?: string }).laneOf) : undefined;
            const phases = (pool ?? (owner as { pool?: { phases?: readonly { id: string }[] } } | undefined)?.pool)?.phases;

            if (!phases) return { ok: false, diagnostics: [diag('invalid-command', '/spec/phaseId', 'The owner does not support phases.')] };

            if (!phases.some((ph) => ph.id === spec.phaseId)) return { ok: false, diagnostics: [diag('invalid-reference', '/spec/phaseId', 'The phase does not exist.')] };
        }

        return { ok: true, pageId: layer.pageId };
    };

    const plan = (spec: DiagramDrawingSpec, bounds: DiagramBounds): Plan => {
        const invalid = validSpec(spec);

        if (invalid) return invalid;

        const target = destination(spec);

        if (target.ok === false) return { ok: false, diagnostics: target.diagnostics };

        if (!(isFiniteNumber(bounds?.x) && isFiniteNumber(bounds?.y) && isFiniteNumber(bounds?.width) && isFiniteNumber(bounds?.height)) || bounds.width <= 0 || bounds.height <= 0) {
            return fail('/bounds', 'The shape needs a finite size larger than zero.', 'invalid-geometry');
        }

        const parent = spec.parentId ? store.getRecord('nodes', spec.parentId) : undefined;
        const container = parent?.container as { containment?: string; padding?: number } | undefined;

        if (parent && container?.containment === 'inside') {
            const pad = container.padding ?? 0;

            if (bounds.x < pad || bounds.y < pad || bounds.x + bounds.width > parent.bounds.width - pad || bounds.y + bounds.height > parent.bounds.height - pad) {
                return fail('/bounds', 'The owner keeps its children inside. Draw the shape within its boundary.', 'invalid-geometry');
            }
        }

        const node: DiagramNodeRecord = {
            id: spec.id ?? deps.nextId('node'),
            type: spec.type,
            pageId: target.pageId,
            layerId: spec.layerId,
            bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height },
            rotation: 0,
            ports: [],
            labels: []
        };

        if (spec.parentId !== undefined) node.parentId = spec.parentId;

        if (spec.phaseId !== undefined) (node as { phaseId?: string }).phaseId = spec.phaseId;

        if (spec.data !== undefined) node.data = JSON.parse(JSON.stringify(spec.data));

        return { ok: true, node };
    };

    const permission = (spec: DiagramDrawingSpec): DiagramEditAvailability => {
        const base = policy.base();

        if (!base.available) return base;

        if (!spec || typeof spec.layerId !== 'string') return AVAILABLE;

        return deps.creationAvailability(spec.layerId, spec.parentId);
    };

    const evaluate = (spec: DiagramDrawingSpec, bounds: DiagramBounds): { availability: DiagramEditAvailability; plan: Plan | null } => {
        if (disposed) return { availability: denied(diag('disposed', '', 'The drawing editor is disposed.')), plan: null };

        const allowed = permission(spec);

        if (!allowed.available) return { availability: allowed, plan: null };

        const planned = plan(spec, bounds);

        if (planned.ok === false) return { availability: denied(planned.diagnostics), plan: planned };

        const validation = store.validateCommands([{ kind: 'add', collection: 'nodes', record: planned.node }]);

        return { availability: validation.length ? denied([...validation]) : AVAILABLE, plan: planned };
    };

    const commit = (node: DiagramNodeRecord, id: string): DiagramEditResult => {
        const result = store.transact({ id, origin: deps.origin(), commands: [{ kind: 'add', collection: 'nodes', record: node }] });
        const edit: DiagramEditResult = result.status === 'committed' || result.status === 'pending' ? { ...result, createdIds: [node.id] } : result;

        if (result.status === 'committed') {
            setState({ status: 'committed', node, reason: '' });
            deps.onCreated?.([node.id]);
        } else if (result.status === 'pending') {
            pendingId = id;
            setState({ status: 'pending', node, reason: '' });
        } else {
            setState({ status: 'rejected', node: null, reason: result.diagnostics[0]?.message ?? 'The shape was not created.' });
        }

        deps.onResult?.(edit);

        return edit;
    };

    // A controlled store settles a pending creation later.
    const stopCommits = store.subscribeCommits((commitEvent) => {
        if (disposed || pendingId === null || commitEvent.id !== pendingId) return;

        pendingId = null;

        if (state.status === 'pending') {
            const node = state.node as DiagramNodeRecord | null;

            setState({ status: 'committed', node, reason: '' });

            if (node) deps.onCreated?.([node.id]);
        }
    });

    const editor: DiagramDrawingEditor = {
        get active() {
            return running !== null;
        },

        getSnapshot: () => state,

        subscribe(listener) {
            const off = emitter.subscribe(listener);

            return () => {
                off();

                return true;
            };
        },

        availability(spec, bounds) {
            return evaluate(spec, bounds ?? PROBE).availability;
        },

        execute(spec, bounds) {
            const id = deps.nextId('tx');
            const { availability, plan: planned } = evaluate(spec, bounds);

            if (!availability.available || !planned || planned.ok === false) {
                const result = rejection(id, store.revision, availability.diagnostics);

                setState({ status: 'rejected', node: null, reason: availability.diagnostics[0]?.message ?? 'The shape was not created.' });
                deps.onResult?.(result);

                return result;
            }

            return commit(planned.node, id);
        },

        begin(spec, start) {
            const id = deps.nextId('draw');

            if (running) editor.cancel();

            if (!isFiniteNumber(start?.x) || !isFiniteNumber(start?.y)) return rejection(id, store.revision, diag('invalid-geometry', '/start', 'The start point is not finite.'));

            const { availability } = evaluate(spec, PROBE);

            if (!availability.available) {
                setState({ status: 'rejected', node: null, reason: availability.diagnostics[0]?.message ?? 'The shape cannot be drawn here.' });

                return rejection(id, store.revision, availability.diagnostics);
            }

            running = { spec, start: { x: start.x, y: start.y }, token: id, last: null, space: spaceOf(spec.parentId) };
            setState({ status: 'preview', node: null, reason: '' });

            return resultOf('pending', id, store.revision);
        },

        update(point) {
            const run = running;

            if (!run) return rejection(deps.nextId('draw'), store.revision, diag('invalid-command', '', 'No drawing is in progress.'));

            const bounds = localBounds(run.start, point, run.space);

            if (!bounds) return rejection(run.token, store.revision, diag('invalid-geometry', '/point', 'The pointer position is not finite.'));

            const { availability, plan: planned } = evaluate(run.spec, bounds);

            if (!availability.available || !planned || planned.ok === false) {
                // The last valid frame stays on screen; a zero-size frame is just not drawn yet.
                const reason = availability.diagnostics[0]?.message ?? 'The shape cannot be drawn here.';

                setState({ status: bounds.width > 0 && bounds.height > 0 ? 'rejected' : 'preview', node: run.last, reason: bounds.width > 0 && bounds.height > 0 ? reason : '' });

                return rejection(run.token, store.revision, availability.diagnostics);
            }

            run.last = planned.node;
            setState({ status: 'preview', node: planned.node, reason: '' });

            return resultOf('pending', run.token, store.revision);
        },

        finish(point) {
            const run = running;

            if (!run) return rejection(deps.nextId('draw'), store.revision, diag('invalid-command', '', 'No drawing is in progress.'));

            if (point) editor.update(point);

            const bounds = point ? localBounds(run.start, point, run.space) : run.last?.bounds;

            running = null;

            if (!bounds || !run.last) {
                setState({ status: 'cancelled', node: null, reason: 'The shape had no size.' });

                const result = resultOf('cancelled', run.token, store.revision);

                deps.onResult?.(result);

                return result;
            }

            const { availability, plan: planned } = evaluate(run.spec, bounds);

            if (!availability.available || !planned || planned.ok === false) {
                const result = rejection(run.token, store.revision, availability.diagnostics);

                setState({ status: 'rejected', node: null, reason: availability.diagnostics[0]?.message ?? 'The shape was not created.' });
                deps.onResult?.(result);

                return result;
            }

            return commit(planned.node, run.token);
        },

        cancel(ownerId, preservePending) {
            if (ownerId !== undefined && running && running.token !== ownerId) return;

            if (running) {
                running = null;
                setState({ status: 'cancelled', node: null, reason: '' });
            } else if (state.status === 'pending' && !preservePending) {
                pendingId = null;
                setState({ status: 'cancelled', node: null, reason: '' });
            }
        },

        dispose() {
            if (disposed) return;

            running = null;
            disposed = true;
            stopCommits();
            emitter.clear();
        }
    };

    return editor;
}

/** The rectangle between two world points, as bounds in the owner's space. Null for a non-finite point. */
function localBounds(a: DiagramPoint, b: DiagramPoint, space: DiagramMatrix): DiagramBounds | null {
    if (!isFiniteNumber(b?.x) || !isFiniteNumber(b?.y)) return null;

    const inv = invertMatrix(space);
    const p = inv ? applyMatrix(inv, a) : a;
    const q = inv ? applyMatrix(inv, b) : b;
    const r = normalizeBounds(p, q);
    const clean = (n: number) => Math.round(n * 1e6) / 1e6;

    return { x: clean(r.x), y: clean(r.y), width: clean(r.width), height: clean(r.height) };
}
