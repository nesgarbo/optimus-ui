/**
 * The editing policy of a session: read-only state, per-record constraints, locked or hidden layers, locked ancestors and a busy store.
 * It answers eligibility questions only; it never builds commands. It is an editor policy, not an authorization boundary: host store writes
 * stay application authority.
 *
 * @module diagram/core/editor-policy
 */
import type { DiagramEditAvailability, DiagramEditConstraints, DiagramEditingOptions, DiagramModel, DiagramPatch, DiagramReadonly, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { AVAILABLE, denied, diag } from './session-support';

export interface EditPolicy {
    readonly readOnly: boolean;
    readonly constraints: ReadonlyMap<string, DiagramEditConstraints>;
    configure(options: DiagramEditingOptions): void;
    constraintsOf(id: string): DiagramEditConstraints | undefined;
    /** The store is idle and the editor is not read-only. */
    base(): DiagramEditAvailability;
    /** Ownership, layer and constraint checks of `ids` for `operation`; `descendants` extends them to the owned subtree. */
    records(ids: Iterable<string>, operation: keyof DiagramEditConstraints, options?: { descendants?: boolean; ignoreReadOnly?: boolean; ignoreLayout?: boolean }): DiagramEditAvailability;
    layer(layerId: string, operation?: string): DiagramEditAvailability;
    patches(patches: readonly DiagramPatch[]): DiagramEditAvailability;
    /** The ID of every owned descendant node and connector of `id`. */
    subtree(id: string): { nodes: string[]; connectors: string[] };
}

type Model = DiagramReadonly<DiagramModel>;

/** Operations a lane record never accepts on its own: its geometry and ownership belong to the pool layout. */
const LAYOUT_OWNED = new Set(['move', 'resize', 'rotate', 'delete', 'duplicate', 'structure', 'order']);

export function createEditPolicy(store: DiagramStore, initial: DiagramEditingOptions = {}): EditPolicy {
    let readOnly = initial.readOnly === true;
    let constraints: ReadonlyMap<string, DiagramEditConstraints> = initial.constraints ?? new Map();

    const children = (model: Model): Map<string, string[]> => {
        const map = new Map<string, string[]>();

        for (const n of model.nodes) if (n.parentId !== undefined) (map.get(n.parentId) ?? map.set(n.parentId, []).get(n.parentId)!).push(n.id);

        return map;
    };

    const subtreeOf = (model: Model, id: string) => {
        const kids = children(model);
        const nodes: string[] = [];
        const queue = [...(kids.get(id) ?? [])];

        while (queue.length) {
            const next = queue.shift()!;

            nodes.push(next);
            queue.push(...(kids.get(next) ?? []));
        }

        const owners = new Set([id, ...nodes]);
        const connectors = model.connectors.filter((c) => c.parentId !== undefined && owners.has(c.parentId)).map((c) => c.id);

        return { nodes, connectors };
    };

    const policy: EditPolicy = {
        get readOnly() {
            return readOnly;
        },
        get constraints() {
            return constraints;
        },
        configure(options) {
            readOnly = options.readOnly === true;
            constraints = options.constraints ?? new Map();
        },
        constraintsOf: (id) => constraints.get(id),

        base() {
            if (readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

            if (store.pendingProposal) return denied(diag('busy', '', 'A proposal is pending.'));

            if (store.activePreviewId !== undefined) return denied(diag('busy', '', 'Another preview is active.'));

            return AVAILABLE;
        },

        layer(layerId, operation = 'edit') {
            const layer = store.getRecord('layers', layerId);

            if (!layer) return denied(diag('invalid-reference', '/layerId', 'The layer does not exist.'));

            if (layer.locked) return denied(diag('invalid-command', `/layers/${layerId}`, `The layer is locked, so it cannot be used to ${operation}.`));

            if (layer.visible === false) return denied(diag('invalid-command', `/layers/${layerId}`, `The layer is hidden, so it cannot be used to ${operation}.`));

            return AVAILABLE;
        },

        records(ids, operation, options = {}) {
            const model = store.getSnapshot();
            const diagnostics = [] as ReturnType<typeof diag>[];

            if (!options.ignoreReadOnly) {
                if (readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

                if (store.pendingProposal) return denied(diag('busy', '', 'A proposal is pending.'));
            }

            const nodes = new Map(model.nodes.map((n) => [n.id, n]));
            const connectors = new Map(model.connectors.map((c) => [c.id, c]));
            const layers = new Map(model.layers.map((l) => [l.id, l]));
            const seen = new Set<string>();

            const checkOne = (id: string, own: boolean) => {
                const c = constraints.get(id);

                if (c?.locked) diagnostics.push(diag('invalid-command', `/${id}`, own ? 'The record is locked.' : 'A locked descendant blocks the operation.'));
                else if (c && (c as Record<string, unknown>)[operation] === false) diagnostics.push(diag('invalid-command', `/${id}`, `The record does not allow this operation (${operation}).`));
            };

            for (const id of ids) {
                if (seen.has(id)) continue;

                seen.add(id);

                const node = nodes.get(id);
                const connector = connectors.get(id);
                const record = node ?? connector;

                if (!record) {
                    diagnostics.push(diag('invalid-reference', `/${id}`, 'The record does not exist.'));
                    continue;
                }

                checkOne(id, true);

                if (node && !options.ignoreLayout && LAYOUT_OWNED.has(operation as string)) {
                    if (node.laneOf !== undefined) diagnostics.push(diag('invalid-command', `/${id}`, 'A lane record is owned by its pool layout; use the swimlane editor.'));
                    else if (node.pool && operation === 'resize') diagnostics.push(diag('invalid-command', `/${id}`, 'A pool is resized through its lanes and phases; use the swimlane editor.'));
                }

                const layer = layers.get(record.layerId);

                if (layer?.locked) diagnostics.push(diag('invalid-command', `/${id}`, 'The record is on a locked layer.'));

                if (layer?.visible === false) diagnostics.push(diag('invalid-command', `/${id}`, 'The record is on a hidden layer.'));

                // A locked ancestor locks everything it owns; operation flags are not inherited.
                const trail = new Set<string>();

                for (let p = record.parentId; p !== undefined && !trail.has(p); p = nodes.get(p)?.parentId) {
                    trail.add(p);

                    if (constraints.get(p)?.locked) diagnostics.push(diag('invalid-command', `/${id}`, 'A locked ancestor blocks the operation.'));
                }

                if (options.descendants && node) {
                    const sub = subtreeOf(model, id);

                    for (const d of [...sub.nodes, ...sub.connectors]) checkOne(d, false);
                }
            }

            return diagnostics.length ? { available: false, diagnostics } : AVAILABLE;
        },

        // History replay is checked against the records it would change, under the current policy.
        patches(patches) {
            if (readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

            const diagnostics = [] as ReturnType<typeof diag>[];
            const model = store.getSnapshot();
            const layers = new Map(model.layers.map((l) => [l.id, l]));

            for (const patch of patches) {
                if (patch.kind !== 'record' || (patch.collection !== 'nodes' && patch.collection !== 'connectors')) continue;

                if (constraints.get(patch.id)?.locked) diagnostics.push(diag('invalid-command', `/${patch.id}`, 'The record is locked.'));

                for (const side of [patch.before, patch.after]) {
                    const layerId = (side as { layerId?: string } | null)?.layerId;

                    if (layerId !== undefined && layers.get(layerId)?.locked) diagnostics.push(diag('invalid-command', `/${patch.id}`, 'The record is on a locked layer.'));
                }
            }

            // Notations add the permissions of the semantic relations a replay restores.
            for (const module of store.notationModules ?? []) {
                if (!module.historyPermissions) continue;

                let extra: ReturnType<NonNullable<typeof module.historyPermissions>> = [];

                try {
                    extra = module.historyPermissions(patches, model);
                } catch {
                    diagnostics.push(diag('invalid-command', '', 'A notation could not check the replay.'));
                }

                for (const item of extra) {
                    const checked = policy.records(
                        item.ids.filter((id) => model.nodes.some((n) => n.id === id) || model.connectors.some((c) => c.id === id)),
                        item.permission,
                        { ignoreReadOnly: true }
                    );

                    if (!checked.available) diagnostics.push(...checked.diagnostics);
                }
            }

            return diagnostics.length ? { available: false, diagnostics } : AVAILABLE;
        },

        subtree: (id) => subtreeOf(store.getSnapshot(), id)
    };

    return policy;
}

/** The size limits a record's constraints impose, with the default minimum of one world unit. */
export function sizeLimits(c: DiagramEditConstraints | undefined): { minWidth: number; minHeight: number; maxWidth: number; maxHeight: number } {
    const positive = (n: number | undefined, fallback: number) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : fallback);

    return { minWidth: positive(c?.minWidth, 1), minHeight: positive(c?.minHeight, 1), maxWidth: positive(c?.maxWidth, Infinity), maxHeight: positive(c?.maxHeight, Infinity) };
}
