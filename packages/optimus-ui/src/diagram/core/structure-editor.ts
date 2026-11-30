/**
 * The structure editor: grouping, ungrouping, reparenting, container settings, and page and layer management. Every command is planned
 * into store commands, checked against policy and the store's own dry-run validation, and committed as one atomic transaction. World
 * placement survives a change of owner: frames, free connector points, waypoints, controls and absolute labels are rebased.
 *
 * @module diagram/core/structure-editor
 */
import type {
    DiagramCommand,
    DiagramConnectorRecord,
    DiagramEditAvailability,
    DiagramEditResult,
    DiagramMatrix,
    DiagramModel,
    DiagramNodeRecord,
    DiagramOrigin,
    DiagramPoint,
    DiagramReadonly,
    DiagramSceneCache,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramStructureCommand,
    DiagramStructureEditor
} from '@openng/optimus-ui/types/diagram';
import type { EditPolicy } from './editor-policy';
import { applyMatrix, IDENTITY_MATRIX, invertMatrix, matrixRotation, multiplyMatrix, nodeWorldMatrix, rotateMatrix, unionAllBounds } from './geometry';
import { selectionRoots } from './editor-plan';
import { AVAILABLE, asEditResult, combineAvailability, denied, diag, isFiniteNumber, rejection, resultOf } from './session-support';

export interface StructureEditorDeps {
    store: DiagramStore;
    getScene: () => DiagramSceneCache;
    policy: EditPolicy;
    nextId: (kind: string) => string;
    origin: () => DiagramOrigin;
    onResult?: (result: DiagramEditResult, command: DiagramStructureCommand) => void;
}

type Model = DiagramReadonly<DiagramModel>;
type Plan = { ok: true; commands: DiagramCommand[]; createdIds?: string[] } | { ok: false; diagnostics: DiagramStoreDiagnostic[] };

const fail = (path: string, message: string, code: DiagramStoreDiagnostic['code'] = 'invalid-command'): Plan => ({ ok: false, diagnostics: [diag(code, path, message)] });

export function createDiagramStructureEditor(deps: StructureEditorDeps): DiagramStructureEditor {
    const { store, policy } = deps;
    let disposed = false;

    /** The local-to-world matrix of the space a record's children live in: its own world transform, or the identity for page space. */
    const spaceOf = (parentId: string | null | undefined): DiagramMatrix => (parentId ? (deps.getScene().nodes.get(parentId)?.transform ?? IDENTITY_MATRIX) : IDENTITY_MATRIX);

    /** Re-expresses a node in `newSpace` so that its world matrix stays what it is. */
    const rebaseNode = (id: string, newSpace: DiagramMatrix): { x: number; y: number; rotation: number } | null => {
        const sn = deps.getScene().nodes.get(id);
        const inv = invertMatrix(newSpace);

        if (!sn || !inv) return null;

        const local = multiplyMatrix(inv, sn.transform);
        const rotation = matrixRotation(local);
        const o = sn.rotationOrigin;
        const turn = rotateMatrix(rotation);
        const at = applyMatrix(local, { x: 0, y: 0 });
        const x = at.x - o.x + (turn.a * o.x + turn.c * o.y);
        const y = at.y - o.y + (turn.b * o.x + turn.d * o.y);
        const clean = (n: number) => Math.round(n * 1e9) / 1e9 || 0;

        return { x: clean(x), y: clean(y), rotation: clean(rotation) };
    };

    const rebasePoint = (p: DiagramPoint, from: DiagramMatrix, to: DiagramMatrix): DiagramPoint => {
        const inv = invertMatrix(to);
        const world = applyMatrix(from, p);
        const out = inv ? applyMatrix(inv, world) : world;

        return { x: Math.round(out.x * 1e9) / 1e9 || 0, y: Math.round(out.y * 1e9) / 1e9 || 0 };
    };

    /** The changes that carry a connector from one owner space to another. */
    const rebaseConnector = (c: DiagramReadonly<DiagramConnectorRecord>, from: DiagramMatrix, to: DiagramMatrix): Partial<DiagramConnectorRecord> => {
        const changes: Partial<DiagramConnectorRecord> = {};
        const point = (p: DiagramPoint) => rebasePoint(p, from, to);

        if (c.source.kind === 'point') changes.source = { kind: 'point', point: point(c.source.point) };

        if (c.target.kind === 'point') changes.target = { kind: 'point', point: point(c.target.point) };

        if (c.waypoints.length) changes.waypoints = c.waypoints.map(point);

        if (c.controls) changes.controls = { control1: point(c.controls.control1), control2: point(c.controls.control2) };

        // A label that follows the path keeps its offsets as vectors; an absolute one moves with its owner.
        if (c.labels.some((l) => !l.path)) changes.labels = c.labels.map((l) => (l.path ? { ...l } : { ...l, position: point(l.position) })) as never;

        return changes;
    };

    const nodeMap = (model: Model) => new Map(model.nodes.map((n) => [n.id, n]));

    const descendantsOf = (model: Model, ids: Iterable<string>): Set<string> => {
        const out = new Set<string>(ids);
        let grew = true;

        while (grew) {
            grew = false;

            for (const n of model.nodes) {
                if (!out.has(n.id) && n.parentId !== undefined && out.has(n.parentId)) {
                    out.add(n.id);
                    grew = true;
                }
            }
        }

        return out;
    };

    const planReparent = (model: Model, command: Extract<DiagramStructureCommand, { kind: 'reparent' }>): Plan => {
        const nodes = nodeMap(model);
        const scene = deps.getScene();
        const roots = selectionRoots(scene, command.ids, model).map((n) => n.id);
        const connectorIds = command.ids.filter((id) => model.connectors.some((c) => c.id === id));

        if (!roots.length && !connectorIds.length) return fail('/ids', 'No visible node or connector to move.');

        const parentId = command.parentId;
        const parent = parentId ? nodes.get(parentId) : undefined;

        if (parentId && !parent) return fail('/parentId', 'The destination does not exist.', 'invalid-reference');

        if (parent && (!parent.container || parent.frame)) return fail('/parentId', 'The destination is not a container.');

        if (parent && (parent.laneOf !== undefined || parent.pool)) return fail('/parentId', 'Lanes and pools take content through the swimlane transfer command.');

        for (const id of roots) {
            const rec = nodes.get(id)!;

            if (rec.laneOf !== undefined) return fail(`/${id}`, 'A lane record cannot be reparented; its pool layout owns it.');

            if (rec.parentId !== undefined && nodes.get(rec.parentId)?.laneOf !== undefined) return fail(`/${id}`, 'Content leaves a lane through the swimlane transfer command.');
        }

        const pageId = command.pageId ?? parent?.pageId ?? model.nodes.find((n) => n.id === roots[0])?.pageId ?? model.connectors.find((c) => c.id === connectorIds[0])?.pageId ?? '';

        if (!model.pages.some((p) => p.id === pageId)) return fail('/pageId', 'The destination page does not exist.', 'invalid-reference');

        if (parent && parent.pageId !== pageId) return fail('/pageId', 'The destination container is on another page.');

        const moved = descendantsOf(model, roots);

        if (parentId && moved.has(parentId)) return fail('/parentId', 'A node cannot become a child of itself or of its own descendant.', 'ownership-cycle');

        const destinationLayer = command.layerId !== undefined ? model.layers.find((l) => l.id === command.layerId) : undefined;

        if (command.layerId !== undefined && (!destinationLayer || destinationLayer.pageId !== pageId)) return fail('/layerId', 'The layer does not exist on the destination page.', 'invalid-reference');

        const firstRoot = roots.length ? nodes.get(roots[0]) : undefined;
        const defaultLayer = destinationLayer?.id ?? (parent ? parent.layerId : firstRoot?.pageId === pageId ? firstRoot.layerId : model.layers.find((l) => l.pageId === pageId)?.id);

        if (!defaultLayer) return fail('/layerId', 'The destination page has no layer.', 'invalid-reference');

        const targetLayer = destinationLayer ?? model.layers.find((l) => l.id === defaultLayer)!;

        if (targetLayer.locked) return fail('/layerId', 'The destination layer is locked.');

        const newSpace = spaceOf(parentId);
        const commands: DiagramCommand[] = [];
        const movedConnectors = new Set<string>();
        const crossesPage = roots.some((id) => nodes.get(id)!.pageId !== pageId);

        // A page move takes the whole owned subgraph; connectors may not be left half on each page.
        if (crossesPage) {
            for (const c of model.connectors) {
                const touches = [c.source, c.target].map((e) => e.kind === 'node' && moved.has(e.nodeId));
                const owned = c.parentId !== undefined && moved.has(c.parentId);

                if (owned || (touches[0] && touches[1])) movedConnectors.add(c.id);
                else if (touches[0] || touches[1]) return fail(`/${c.id}`, 'A connector cannot connect nodes on different pages.');
            }

            // A page-link target that moves keeps its links valid by following it.
            for (const n of model.nodes) {
                if (n.link?.nodeId !== undefined && moved.has(n.link.nodeId) && n.link.pageId !== pageId) commands.push({ kind: 'update', collection: 'nodes', id: n.id, changes: { link: { pageId, nodeId: n.link.nodeId } } });
            }
        }

        for (const id of roots) {
            const rec = nodes.get(id)!;
            const frame = rebaseNode(id, newSpace);

            if (!frame) return fail(`/${id}`, 'The node cannot be rebased into the destination.');

            const changes: Partial<DiagramNodeRecord> = { bounds: { x: frame.x, y: frame.y, width: rec.bounds.width, height: rec.bounds.height }, rotation: frame.rotation };

            if (parentId) changes.parentId = parentId;

            if (rec.layerId !== targetLayer.id) changes.layerId = targetLayer.id;

            if (rec.pageId !== pageId) changes.pageId = pageId;

            // `parentId: undefined` is not a valid update; moving to page space needs a full replacement of the record.
            if (!parentId && rec.parentId !== undefined) {
                const next = { ...(rec as DiagramNodeRecord), ...changes } as DiagramNodeRecord;

                delete next.parentId;
                commands.push({ kind: 'replace', collection: 'nodes', record: next });
            } else if (parentId !== rec.parentId || Object.keys(changes).length > 1 || changes.bounds!.x !== rec.bounds.x || changes.bounds!.y !== rec.bounds.y || changes.rotation !== rec.rotation) {
                commands.push({ kind: 'update', collection: 'nodes', id, changes });
            }
        }

        // Descendants keep their local coordinates, but their page and (for a layer change) layer follow the root.
        if (crossesPage) {
            for (const id of moved) {
                if (roots.includes(id)) continue;

                const rec = nodes.get(id)!;

                commands.push({ kind: 'update', collection: 'nodes', id, changes: { pageId, layerId: rec.layerId === nodes.get(roots.find((r) => descendantsOf(model, [r]).has(id))!)!.layerId ? targetLayer.id : rec.layerId } });
            }
        }

        for (const id of crossesPage ? [...movedConnectors] : connectorIds) {
            const c = model.connectors.find((x) => x.id === id)!;
            const changes: Partial<DiagramConnectorRecord> = {};

            if (c.pageId !== pageId) changes.pageId = pageId;

            if (c.layerId !== targetLayer.id && connectorIds.includes(id)) changes.layerId = targetLayer.id;
            else if (c.pageId !== pageId) changes.layerId = targetLayer.id;

            // An explicitly moved connector changes owner; one that travels with its subgraph keeps its own space.
            if (connectorIds.includes(id)) {
                Object.assign(changes, rebaseConnector(c, spaceOf(c.parentId), newSpace));

                if (parentId) changes.parentId = parentId;
            }

            if (connectorIds.includes(id) && !parentId && c.parentId !== undefined) {
                const next = { ...(c as DiagramConnectorRecord), ...changes } as DiagramConnectorRecord;

                delete next.parentId;
                commands.push({ kind: 'replace', collection: 'connectors', record: next });
            } else if (Object.keys(changes).length) commands.push({ kind: 'update', collection: 'connectors', id, changes });
        }

        return { ok: true, commands };
    };

    const planGroup = (model: Model, command: Extract<DiagramStructureCommand, { kind: 'group' }>): Plan => {
        const g = command.group;
        const nodes = nodeMap(model);

        if (!g || typeof g !== 'object' || !g.id) return fail('/group', 'The group needs a complete node record.');

        if (!g.container) return fail('/group/container', 'A group needs a container.');

        if (nodes.has(g.id) || model.connectors.some((c) => c.id === g.id) || model.pages.some((p) => p.id === g.id) || model.layers.some((l) => l.id === g.id)) return fail('/group/id', 'The ID is already used.', 'duplicate-id');

        const roots = selectionRoots(deps.getScene(), command.ids, model);

        if (roots.length < 1) return fail('/ids', 'Grouping needs at least one node.');

        const first = nodes.get(roots[0].id)!;

        for (const r of roots) {
            const rec = nodes.get(r.id)!;

            if (rec.pageId !== g.pageId || rec.parentId !== g.parentId || rec.layerId !== g.layerId) return fail(`/${r.id}`, 'The nodes must share the page, layer and parent of the group.');
        }

        if (first.pageId !== g.pageId) return fail('/group/pageId', 'The group is on another page.');

        // The group's own bounds frame its members unless the caller authored them.
        const frame = unionAllBounds(roots.map((r) => r.worldBounds))!;
        const parentSpace = spaceOf(g.parentId);
        const inv = invertMatrix(parentSpace);
        const topLeft = inv ? applyMatrix(inv, { x: frame.x, y: frame.y }) : { x: frame.x, y: frame.y };
        const authored = g.bounds && isFiniteNumber(g.bounds.x) && g.bounds.width > 0 && g.bounds.height > 0;
        const bounds = authored ? { ...g.bounds } : { x: topLeft.x, y: topLeft.y, width: frame.width, height: frame.height };
        const record: DiagramNodeRecord = { ...(g as DiagramNodeRecord), bounds, rotation: g.rotation ?? 0, ports: g.ports ?? [], labels: g.labels ?? [] };
        const groupSpace = nodeWorldMatrix(g.parentId ? parentSpace : null, bounds.x, bounds.y, record.rotation, { x: bounds.width / 2, y: bounds.height / 2 });
        const commands: DiagramCommand[] = [{ kind: 'add', collection: 'nodes', record, index: undefined }];

        for (const r of roots) {
            const frameLocal = rebaseNode(r.id, groupSpace);

            if (!frameLocal) return fail(`/${r.id}`, 'The node cannot be rebased into the group.');

            const rec = nodes.get(r.id)!;

            commands.push({ kind: 'update', collection: 'nodes', id: r.id, changes: { parentId: g.id, bounds: { x: frameLocal.x, y: frameLocal.y, width: rec.bounds.width, height: rec.bounds.height }, rotation: frameLocal.rotation } });
        }

        // Connectors parented to a grouped node already live in that node's space; free-point ones owned by the old parent stay where they are.
        return { ok: true, commands, createdIds: [g.id] };
    };

    const planUngroup = (model: Model, command: Extract<DiagramStructureCommand, { kind: 'ungroup' }>): Plan => {
        const nodes = nodeMap(model);
        const group = nodes.get(command.id);

        if (!group) return fail('/id', 'The group does not exist.', 'invalid-reference');

        if (!group.container) return fail('/id', 'The node is not a container.');

        for (const c of model.connectors) {
            if ((c.source.kind === 'node' && c.source.nodeId === group.id) || (c.target.kind === 'node' && c.target.nodeId === group.id)) return fail('/id', 'A connector ends on this container.');
        }

        if (model.nodes.some((n) => n.link?.nodeId === group.id)) return fail('/id', 'A page link points to this container.');

        if (model.nodes.some((n) => n.attachment?.nodeId === group.id)) return fail('/id', 'A node is attached to this container.');

        const newSpace = spaceOf(group.parentId);
        const commands: DiagramCommand[] = [];

        for (const child of model.nodes.filter((n) => n.parentId === group.id)) {
            const frame = rebaseNode(child.id, newSpace);

            if (!frame) return fail(`/${child.id}`, 'The node cannot be rebased out of the group.');

            const bounds = { x: frame.x, y: frame.y, width: child.bounds.width, height: child.bounds.height };

            if (group.parentId !== undefined) commands.push({ kind: 'update', collection: 'nodes', id: child.id, changes: { parentId: group.parentId, bounds, rotation: frame.rotation } });
            else {
                const next = { ...(child as DiagramNodeRecord), bounds, rotation: frame.rotation };

                delete next.parentId;
                commands.push({ kind: 'replace', collection: 'nodes', record: next });
            }
        }

        for (const c of model.connectors.filter((x) => x.parentId === group.id)) {
            const changes = rebaseConnector(c, spaceOf(group.id), newSpace);

            if (group.parentId !== undefined) commands.push({ kind: 'update', collection: 'connectors', id: c.id, changes: { ...changes, parentId: group.parentId } });
            else {
                const next = { ...(c as DiagramConnectorRecord), ...changes };

                delete next.parentId;
                commands.push({ kind: 'replace', collection: 'connectors', record: next });
            }
        }

        commands.push({ kind: 'remove', collection: 'nodes', id: group.id });

        return { ok: true, commands };
    };

    const planContainer = (model: Model, command: Extract<DiagramStructureCommand, { kind: 'container' }>): Plan => {
        const node = model.nodes.find((n) => n.id === command.id);
        const v = command.value as Record<string, unknown> | undefined;

        if (!node) return fail('/id', 'The node does not exist.', 'invalid-reference');

        if (node.frame) return fail('/id', 'A frame cannot be a container.');

        if (!v || typeof v !== 'object') return fail('/value', 'The container settings are not valid.');

        for (const key of ['padding', 'gap', 'minWidth', 'minHeight'] as const) {
            if (v[key] !== undefined && (!isFiniteNumber(v[key]) || (v[key] as number) < (key.startsWith('min') ? 0.01 : 0)))
                return fail(`/value/${key}`, key.startsWith('min') ? 'The minimum must be finite and at least 0.01.' : 'The value must be finite and not negative.');
        }

        if (node.laneOf !== undefined || node.pool) return fail('/id', 'A pool or lane container is owned by its layout; use the swimlane editor.');

        return { ok: true, commands: [{ kind: 'update', collection: 'nodes', id: command.id, changes: { container: { ...(command.value as object) } } }] };
    };

    const planPageRemove = (model: Model, command: Extract<DiagramStructureCommand, { kind: 'page-remove' }>): Plan => {
        if (!model.pages.some((p) => p.id === command.id)) return fail('/id', 'The page does not exist.', 'invalid-reference');

        if (model.nodes.some((n) => n.link?.pageId === command.id && n.pageId !== command.id)) return fail('/id', 'A page link from another page points here.');

        const layers = model.layers.filter((l) => l.pageId === command.id);
        const nodes = model.nodes.filter((n) => n.pageId === command.id);
        const connectors = model.connectors.filter((c) => c.pageId === command.id);

        if ((layers.length || nodes.length || connectors.length) && !command.cascade) return fail('/cascade', 'The page has layers or content; removing it needs `cascade`.');

        return {
            ok: true,
            commands: [
                ...connectors.map((c): DiagramCommand => ({ kind: 'remove', collection: 'connectors', id: c.id })),
                ...nodes.map((n): DiagramCommand => ({ kind: 'remove', collection: 'nodes', id: n.id })),
                ...layers.map((l): DiagramCommand => ({ kind: 'remove', collection: 'layers', id: l.id })),
                { kind: 'remove', collection: 'pages', id: command.id }
            ]
        };
    };

    const planLayerRemove = (model: Model, command: Extract<DiagramStructureCommand, { kind: 'layer-remove' }>): Plan => {
        const layer = model.layers.find((l) => l.id === command.id);

        if (!layer) return fail('/id', 'The layer does not exist.', 'invalid-reference');

        const nodes = model.nodes.filter((n) => n.layerId === layer.id);
        const connectors = model.connectors.filter((c) => c.layerId === layer.id);
        const commands: DiagramCommand[] = [];

        if (nodes.length || connectors.length) {
            const to = command.relocateTo ? model.layers.find((l) => l.id === command.relocateTo) : undefined;

            if (!command.relocateTo) return fail('/relocateTo', 'The layer has content; choose another layer of the page to receive it.');

            if (!to || to.id === layer.id || to.pageId !== layer.pageId) return fail('/relocateTo', 'The destination must be another layer of the same page.', 'invalid-reference');

            if (to.locked) return fail('/relocateTo', 'The destination layer is locked.');

            for (const n of nodes) commands.push({ kind: 'update', collection: 'nodes', id: n.id, changes: { layerId: to.id } });

            for (const c of connectors) commands.push({ kind: 'update', collection: 'connectors', id: c.id, changes: { layerId: to.id } });
        }

        commands.push({ kind: 'remove', collection: 'layers', id: layer.id });

        return { ok: true, commands };
    };

    const planLayerOrder = (model: Model, command: Extract<DiagramStructureCommand, { kind: 'layer-order' }>): Plan => {
        const own = model.layers.filter((l) => l.pageId === command.pageId).map((l) => l.id);

        if (!own.length) return fail('/pageId', 'The page has no layers.', 'invalid-reference');

        const given = [...command.ids];

        if (given.length !== own.length || new Set(given).size !== given.length || given.some((id) => !own.includes(id))) return fail('/ids', 'List every layer of the page exactly once.');

        // The page's layers keep their slots in the global order; only they are permuted among those slots.
        const all = model.layers.map((l) => l.id);
        const slots = all.map((id, i) => (own.includes(id) ? i : -1)).filter((i) => i >= 0);
        const next = [...all];

        slots.forEach((slot, i) => (next[slot] = given[i]));

        return { ok: true, commands: next.every((id, i) => id === all[i]) ? [] : [{ kind: 'reorder', collection: 'layers', ids: next }] };
    };

    const plan = (command: DiagramStructureCommand): Plan => {
        const model = store.getSnapshot();

        switch (command?.kind) {
            case 'group':
                return planGroup(model, command);
            case 'ungroup':
                return planUngroup(model, command);
            case 'reparent':
                return planReparent(model, command);
            case 'container':
                return planContainer(model, command);
            case 'page-add':
                if (!command.page || !command.layer) return fail('/page', 'A page needs its first layer.');

                if (command.layer.pageId !== command.page.id) return fail('/layer/pageId', 'The layer must belong to the new page.');

                return {
                    ok: true,
                    commands: [
                        { kind: 'add', collection: 'pages', record: command.page },
                        { kind: 'add', collection: 'layers', record: command.layer }
                    ],
                    createdIds: [command.page.id, command.layer.id]
                };
            case 'page-update':
                if (typeof command.name !== 'string') return fail('/name', 'The name must be text.');

                return { ok: true, commands: [{ kind: 'update', collection: 'pages', id: command.id, changes: { name: command.name } }] };
            case 'page-remove':
                return planPageRemove(model, command);
            case 'layer-add':
                return { ok: true, commands: [{ kind: 'add', collection: 'layers', record: command.layer }], createdIds: [command.layer?.id] };
            case 'layer-update': {
                const changes: Record<string, unknown> = {};

                for (const key of ['name', 'visible', 'locked'] as const) if (command.changes && key in command.changes) changes[key] = command.changes[key];

                return { ok: true, commands: [{ kind: 'update', collection: 'layers', id: command.id, changes }] };
            }
            case 'layer-order':
                return planLayerOrder(model, command);
            case 'layer-remove':
                return planLayerRemove(model, command);
            default:
                return fail('/kind', 'The structure command is not known.');
        }
    };

    /** Policy of one command: read-only state, the records it touches, and the layers or pages it uses. */
    const permission = (command: DiagramStructureCommand): DiagramEditAvailability => {
        const base = policy.base();

        if (!base.available) return base;

        const model = store.getSnapshot();
        const constrained = (id: string) => {
            const c = policy.constraintsOf(id);

            return c?.locked || c?.structure === false ? denied(diag('invalid-command', `/${id}`, 'The record does not allow structure changes.')) : AVAILABLE;
        };

        switch (command?.kind) {
            case 'group':
            case 'reparent': {
                const ids = [...command.ids];
                const sources = policy.records(ids, 'structure', { descendants: true });

                if (command.kind === 'reparent') {
                    const parent = command.parentId ? policy.records([command.parentId], 'structure') : AVAILABLE;
                    const layer = command.layerId ? policy.layer(command.layerId, 'receive content') : AVAILABLE;

                    return combineAvailability(sources, parent, layer);
                }

                return combineAvailability(sources, command.group?.layerId ? policy.layer(command.group.layerId, 'receive content') : AVAILABLE);
            }
            case 'ungroup':
            case 'container':
                return policy.records([command.id], 'structure');
            case 'layer-update':
            case 'layer-order':
            case 'layer-remove': {
                const id = command.kind === 'layer-order' ? '' : command.id;
                const own = id && model.layers.some((l) => l.id === id) ? constrained(id) : AVAILABLE;

                return own;
            }
            case 'page-update':
            case 'page-remove':
                return constrained(command.id);
            default:
                return AVAILABLE;
        }
    };

    const evaluate = (command: DiagramStructureCommand): { availability: DiagramEditAvailability; plan: Plan | null } => {
        if (disposed) return { availability: denied(diag('disposed', '', 'The structure editor is disposed.')), plan: null };

        const allowed = permission(command);

        if (!allowed.available) return { availability: allowed, plan: null };

        const planned = plan(command);

        if (planned.ok === false) return { availability: denied(planned.diagnostics), plan: planned };

        const extra = editor.additionalCheck?.(planned.commands) ?? AVAILABLE;
        const validation = store.validateCommands(planned.commands);

        return { availability: combineAvailability(extra, validation.length ? denied([...validation]) : AVAILABLE), plan: planned };
    };

    const editor: DiagramStructureEditor = {
        additionalCheck: undefined,

        commandAvailability: (command) => evaluate(command).availability,
        availability: (command) => evaluate(command).availability,

        execute(command) {
            const id = deps.nextId('tx');
            const { availability, plan: planned } = evaluate(command);

            if (!availability.available || !planned || planned.ok === false) {
                const result = rejection(id, store.revision, availability.diagnostics);

                deps.onResult?.(result, command);

                return result;
            }

            if (!planned.commands.length) {
                const result = resultOf('noop', id, store.revision);

                deps.onResult?.(result, command);

                return result;
            }

            const result = asEditResult(store.transact({ id, origin: deps.origin(), commands: planned.commands }), planned.createdIds);

            deps.onResult?.(result, command);

            return result;
        },

        historyAvailability(direction) {
            if (policy.readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

            return policy.patches(store.inspectHistory(direction));
        },

        cancel() {
            // Structural commands are atomic: there is no transient state to discard.
        },

        dispose() {
            disposed = true;
        }
    };

    return editor;
}
