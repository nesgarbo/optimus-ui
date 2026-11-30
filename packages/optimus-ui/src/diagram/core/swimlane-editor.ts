/**
 * The swimlane editor: pools, lanes and phases as atomic commands, plus the gesture lifecycle (begin, update, finish, cancel) that the
 * viewport tools use. A command is planned into store commands, checked against policy, content fit and the store's own dry-run, and
 * committed as one transaction. Gesture previews are portable proposed scenes that never reach the store.
 *
 * @module diagram/core/swimlane-editor
 */
import type {
    DiagramCommand,
    DiagramConnectorRecord,
    DiagramEditAvailability,
    DiagramMatrix,
    DiagramModel,
    DiagramNodeRecord,
    DiagramOrigin,
    DiagramPoint,
    DiagramPool,
    DiagramPoolHit,
    DiagramReadonly,
    DiagramSceneCache,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramSwimlaneCommand,
    DiagramSwimlaneEditor,
    DiagramSwimlaneState,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import type { EditPolicy } from './editor-policy';
import { selectionRoots } from './editor-plan';
import { applyMatrix, IDENTITY_MATRIX, invertMatrix, matrixRotation, multiplyMatrix, rotateMatrix } from './geometry';
import { isValidDiagramId } from './ids';
import { rotatedExtent } from './organization-validate';
import { createDiagramScene } from './scene';
import { AVAILABLE, combineAvailability, denied, diag, Emitter, freeze, isFiniteNumber, rejection, resultOf } from './session-support';
import { hitDiagramPool, layoutDiagramPool, minimumSize, phaseStart, poolAlongExtent, poolLaneHeaderSize } from './swimlane-layout';

export interface SwimlaneEditorDeps {
    store: DiagramStore;
    getScene: () => DiagramSceneCache;
    policy: EditPolicy;
    getPageId: () => string;
    nextId: (kind: string) => string;
    origin: () => DiagramOrigin;
    onResult?: (result: DiagramTransactionResult, command: DiagramSwimlaneCommand) => void;
}

type Model = DiagramReadonly<DiagramModel>;
type Node = DiagramReadonly<DiagramNodeRecord>;
type Pool = DiagramReadonly<DiagramPool>;
type Plan = { ok: true; commands: DiagramCommand[]; affected: string[]; createdIds?: string[] } | { ok: false; diagnostics: DiagramStoreDiagnostic[] };

const EPS = 1e-6;
const fail = (path: string, message: string, code: DiagramStoreDiagnostic['code'] = 'invalid-command'): Plan => ({ ok: false, diagnostics: [diag(code, path, message)] });
const clean = (n: number) => Math.round(n * 1e9) / 1e9 || 0;
const IDLE: DiagramReadonly<DiagramSwimlaneState> = freeze({ status: 'idle', command: null, scene: null, affectedIds: [], result: null } as DiagramSwimlaneState);

/** Applies a plan to a copy of the model: enough to project a proposed scene for a gesture overlay. */
function applyCommands(model: Model, commands: readonly DiagramCommand[]): DiagramModel {
    const next = { ...(model as DiagramModel), nodes: [...model.nodes], connectors: [...model.connectors] } as DiagramModel;

    for (const command of commands) {
        if (command.kind === 'replace-model' || command.collection === 'pages' || command.collection === 'layers') continue;

        const list = (command.collection === 'nodes' ? next.nodes : next.connectors) as { id: string }[];

        if (command.kind === 'add') list.push(command.record as { id: string });
        else if (command.kind === 'replace') {
            const at = list.findIndex((r) => r.id === command.record.id);

            if (at >= 0) list[at] = command.record as { id: string };
        } else if (command.kind === 'update') {
            const at = list.findIndex((r) => r.id === command.id);

            if (at >= 0) list[at] = { ...list[at], ...(command.changes as object) };
        } else if (command.kind === 'remove') {
            const at = list.findIndex((r) => r.id === command.id);

            if (at >= 0) list.splice(at, 1);
        }
    }

    return next;
}

export function createDiagramSwimlaneEditor(deps: SwimlaneEditorDeps): DiagramSwimlaneEditor {
    const { store, policy } = deps;
    const emitter = new Emitter<void>();
    let state: DiagramReadonly<DiagramSwimlaneState> = IDLE;
    let running: { token: string; command: DiagramSwimlaneCommand } | null = null;
    let pendingId: string | null = null;
    let disposed = false;

    const setState = (next: DiagramSwimlaneState) => {
        state = freeze({ ...next });
        emitter.emit();
    };

    const nodeMap = (model: Model) => new Map(model.nodes.map((n) => [n.id, n]));

    const usedIds = (model: Model): Set<string> =>
        new Set([model.id, ...model.pages.map((p) => p.id), ...model.layers.map((l) => l.id), ...model.nodes.map((n) => n.id), ...model.connectors.map((c) => c.id), ...model.nodes.flatMap((n) => n.pool?.phases.map((p) => p.id) ?? [])]);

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

    const spaceOf = (parentId: string | null | undefined): DiagramMatrix => (parentId ? (deps.getScene().nodes.get(parentId)?.transform ?? IDENTITY_MATRIX) : IDENTITY_MATRIX);

    /** The saved position and rotation that keep a node's world matrix inside another owner space. */
    const rebaseNode = (id: string, space: DiagramMatrix): { x: number; y: number; rotation: number } | null => {
        const sn = deps.getScene().nodes.get(id);
        const inv = invertMatrix(space);

        if (!sn || !inv) return null;

        const local = multiplyMatrix(inv, sn.transform);
        const rotation = matrixRotation(local);
        const o = sn.rotationOrigin;
        const turn = rotateMatrix(rotation);
        const at = applyMatrix(local, { x: 0, y: 0 });

        return { x: clean(at.x - o.x + (turn.a * o.x + turn.c * o.y)), y: clean(at.y - o.y + (turn.b * o.x + turn.d * o.y)), rotation: clean(rotation) };
    };

    const effectiveSize = (node: Node): { width: number; height: number } => {
        const scene = deps.getScene().nodes.get(node.id)?.localBounds;

        return scene ? { width: scene.width, height: scene.height } : { width: node.bounds.width, height: node.bounds.height };
    };

    // ---- pool replanning -----------------------------------------------------------------------------------------------

    const checkPool = (pool: Pool, path: string): DiagramStoreDiagnostic | null => {
        if (!pool.lanes.length) return diag('invalid-command', path, 'A pool needs at least one lane.');

        for (const [kind, list] of [
            ['lane', pool.lanes],
            ['phase', pool.phases]
        ] as const) {
            const seen = new Set<string>();

            for (const item of list) {
                if (!isValidDiagramId(item.id)) return diag('invalid-id', path, `The ${kind} ID is not valid.`);

                if (seen.has(item.id)) return diag('duplicate-id', path, `The ${kind} ${item.id} is listed twice.`);

                seen.add(item.id);

                if (typeof item.name !== 'string') return diag('invalid-command', path, `The ${kind} name must be text.`);

                if (!isFiniteNumber(item.size) || (item.minSize !== undefined && !isFiniteNumber(item.minSize))) return diag('invalid-geometry', path, `The ${kind} size must be finite.`);

                if (item.size < minimumSize(item)) return diag('invalid-geometry', path, `The ${kind} ${item.name} must be at least ${minimumSize(item)} units.`);
            }
        }

        for (const key of ['headerSize', 'laneHeaderSize', 'phaseHeaderSize', 'length'] as const) {
            const value = pool[key];

            if (value !== undefined && (!isFiniteNumber(value) || value < 0)) return diag('invalid-geometry', path, `${key} must be finite and not negative.`);
        }

        return null;
    };

    /** The pool node position that keeps the world position of the content origin when the pool changes size, even rotated. */
    const keepOrigin = (node: Node, width: number, height: number): { x: number; y: number } => {
        if (!node.rotation) return { x: node.bounds.x, y: node.bounds.y };

        const rad = (node.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const world = (b: { x: number; y: number; width: number; height: number }) => ({ x: b.x + b.width / 2 + (-b.width / 2) * cos + (b.height / 2) * sin, y: b.y + b.height / 2 + (-b.width / 2) * sin + (-b.height / 2) * cos });
        const before = world(node.bounds);
        const probe = world({ x: 0, y: 0, width, height });

        return { x: clean(node.bounds.x + before.x - probe.x - node.bounds.x), y: clean(node.bounds.y + before.y - probe.y - node.bounds.y) };
    };

    interface Replan {
        model: Model;
        pool: Node;
        next: Pool;
        /** Lane IDs that are new in `next`; their records are added by the caller. */
        added?: ReadonlySet<string>;
        /** Members moved to another lane, by ID. */
        relocate?: ReadonlyMap<string, string>;
        /** Members whose phase is cleared, or moved to another phase. */
        phaseOf?: ReadonlyMap<string, string | null>;
        /** Skip members that the caller removes. */
        removed?: ReadonlySet<string>;
    }

    /** Commands that carry a pool and everything it lays out from the old record to `next`, or the reason it cannot. */
    const replan = (input: Replan): { ok: true; commands: DiagramCommand[]; affected: string[] } | { ok: false; diagnostics: DiagramStoreDiagnostic[] } => {
        const { model, pool: node, next } = input;
        const old = node.pool!;
        const invalid = checkPool(next, `/${node.id}/pool`);

        if (invalid) return { ok: false, diagnostics: [invalid] };

        const nodes = nodeMap(model);
        const layout = layoutDiagramPool(next);
        const oldHorizontal = old.orientation !== 'vertical';
        const horizontal = next.orientation !== 'vertical';
        const oldLH = poolLaneHeaderSize(old);
        const newLH = poolLaneHeaderSize(next);
        const commands: DiagramCommand[] = [];
        const affected = [node.id];
        const origin = keepOrigin(node, layout.bounds.width, layout.bounds.height);

        commands.push({ kind: 'update', collection: 'nodes', id: node.id, changes: { pool: JSON.parse(JSON.stringify(next)), bounds: { x: origin.x, y: origin.y, width: layout.bounds.width, height: layout.bounds.height } } });

        // Lane records follow their layout slot; a collapsed lane keeps its expanded size in the pool.
        next.lanes.forEach((lane, i) => {
            const rec = nodes.get(lane.id);
            const b = layout.lanes[i].bounds;

            if (!rec) return;

            const container = { ...(rec.container ?? { sizing: 'fixed' as const, clip: true }) } as NonNullable<DiagramNodeRecord['container']>;

            if (lane.collapsed) container.collapsed = true;
            else delete container.collapsed;

            const changes: Partial<DiagramNodeRecord> = { bounds: { x: b.x, y: b.y, width: b.width, height: b.height }, container };
            const title = rec.data && typeof rec.data['title'] === 'string' ? rec.data['title'] : undefined;

            if (title !== undefined && title !== lane.name) changes.data = { ...(rec.data as object), title: lane.name } as DiagramNodeRecord['data'];

            commands.push({ kind: 'replace', collection: 'nodes', record: { ...(rec as DiagramNodeRecord), ...changes } });
            affected.push(lane.id);
        });

        // Members move with their lane and phase. Their saved offsets are in lane-local units from the lane's own corner.
        const members = model.nodes.filter((n) => n.parentId !== undefined && n.attachment === undefined && old.lanes.some((l) => l.id === n.parentId) && !input.removed?.has(n.id));

        for (const member of members) {
            const fromLane = member.parentId!;
            const toLane = input.relocate?.get(member.id) ?? fromLane;
            const laneIndex = next.lanes.findIndex((l) => l.id === toLane);

            if (laneIndex < 0) return { ok: false, diagnostics: [diag('invalid-command', `/${member.id}`, 'The lane that owns this content does not exist after the change.')] };

            const size = effectiveSize(member);
            const cx = member.bounds.x + member.bounds.width / 2;
            const cy = member.bounds.y + member.bounds.height / 2;
            // Along and across the pool, in the old orientation.
            let u = oldHorizontal ? cx : cy;
            const v = oldHorizontal ? cy : cx;
            const oldPhase = member.phaseId;
            const newPhase = input.phaseOf?.has(member.id) ? input.phaseOf.get(member.id)! : (oldPhase ?? null);

            const from = oldPhase !== undefined ? phaseStart(old, oldPhase) : null;
            const to = newPhase !== null ? phaseStart(next, newPhase) : null;

            if (from !== null && to !== null) u = u - from + to;
            else u = u + (newLH - oldLH);

            const ncx = horizontal ? u : v;
            const ncy = horizontal ? v : u;
            const bounds = { x: clean(ncx - member.bounds.width / 2), y: clean(ncy - member.bounds.height / 2), width: member.bounds.width, height: member.bounds.height };
            const lane = layout.lanes[laneIndex];

            if (!next.lanes[laneIndex].collapsed) {
                const content = { x: lane.content.x - lane.bounds.x, y: lane.content.y - lane.bounds.y, width: lane.content.width, height: lane.content.height };
                const extent = rotatedExtent({ x: bounds.x + (member.bounds.width - size.width) / 2, y: bounds.y + (member.bounds.height - size.height) / 2, width: size.width, height: size.height }, member.rotation);

                if (extent.x < content.x - EPS || extent.y < content.y - EPS || extent.x + extent.width > content.x + content.width + EPS || extent.y + extent.height > content.y + content.height + EPS) {
                    return { ok: false, diagnostics: [diag('invalid-geometry', `/${member.id}`, `The content ${nameOf(member)} no longer fits in the lane ${next.lanes[laneIndex].name}.`)] };
                }

                if (newPhase !== null) {
                    const start = phaseStart(next, newPhase);
                    const phase = next.phases.find((p) => p.id === newPhase);

                    if (start !== null && phase) {
                        const along = horizontal ? [extent.x, extent.x + extent.width] : [extent.y, extent.y + extent.height];

                        if (along[0] < start - EPS || along[1] > start + phase.size + EPS) {
                            return { ok: false, diagnostics: [diag('invalid-geometry', `/${member.id}`, `The content ${nameOf(member)} no longer fits in the phase ${phase.name}.`)] };
                        }
                    }
                }
            }

            const changed = toLane !== fromLane || newPhase !== (oldPhase ?? null) || Math.abs(bounds.x - member.bounds.x) > EPS || Math.abs(bounds.y - member.bounds.y) > EPS;

            if (!changed) continue;

            const record = { ...(member as DiagramNodeRecord), bounds, parentId: toLane } as DiagramNodeRecord;

            if (newPhase === null) delete record.phaseId;
            else record.phaseId = newPhase;

            commands.push({ kind: 'replace', collection: 'nodes', record });
            affected.push(member.id);
        }

        // Members of a lane move into the changed orientation; connectors keep their saved geometry.
        return { ok: true, commands, affected };
    };

    const nameOf = (n: Node): string => (n.data && typeof n.data['title'] === 'string' ? (n.data['title'] as string) : n.id);

    const poolNode = (model: Model, id: string): { node: Node } | { error: Plan } => {
        const node = model.nodes.find((n) => n.id === id);

        if (!node) return { error: fail('/poolId', 'The pool does not exist.', 'invalid-reference') };

        if (!node.pool) return { error: fail('/poolId', 'The node is not a pool.') };

        return { node };
    };

    const laneRecord = (id: string, poolId: string, title: string): DiagramNodeRecord => {
        const pool = store.getRecord('nodes', poolId)!;

        return {
            id,
            type: 'lane',
            pageId: pool.pageId,
            layerId: pool.layerId,
            bounds: { x: 0, y: 0, width: 1, height: 1 },
            rotation: 0,
            ports: [],
            labels: [],
            parentId: poolId,
            laneOf: poolId,
            container: { sizing: 'fixed', clip: true },
            data: { title }
        };
    };

    const hasContent = (model: Model, id: string) => model.nodes.some((n) => n.parentId === id) || model.connectors.some((c) => c.parentId === id);

    // ---- planners ------------------------------------------------------------------------------------------------------

    const planUpdate = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'update' }>): Plan => {
        const found = poolNode(model, command.poolId);

        if ('error' in found) return found.error;

        const changes = command.changes ?? {};
        const allowed = new Set(['orientation', 'headerSize', 'headerPosition', 'laneHeaderSize', 'phaseHeaderSize', 'length']);

        for (const key of Object.keys(changes)) if (!allowed.has(key)) return fail('/changes', `The pool setting ${key} is not known.`);

        if (changes.orientation !== undefined && changes.orientation !== 'horizontal' && changes.orientation !== 'vertical') return fail('/changes/orientation', 'The orientation must be horizontal or vertical.');

        if (changes.headerPosition !== undefined && changes.headerPosition !== 'top' && changes.headerPosition !== 'left') return fail('/changes/headerPosition', 'The header position must be top or left.');

        const next = { ...(JSON.parse(JSON.stringify(found.node.pool)) as DiagramPool), ...(changes as object) } as DiagramPool;
        const result = replan({ model, pool: found.node, next });

        return result.ok ? { ok: true, commands: result.commands, affected: result.affected } : result;
    };

    const planInsert = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'lane-insert' | 'phase-insert' }>): Plan => {
        const found = poolNode(model, command.poolId);

        if ('error' in found) return found.error;

        const next = JSON.parse(JSON.stringify(found.node.pool)) as DiagramPool;
        const isLane = command.kind === 'lane-insert';
        const item = isLane ? command.lane : command.phase;
        const list = (isLane ? next.lanes : next.phases) as { id: string }[];

        if (!item || typeof item !== 'object' || !isValidDiagramId(item.id)) return fail(isLane ? '/lane' : '/phase', 'The entry needs a valid ID.', 'invalid-id');

        if (usedIds(model).has(item.id)) return fail(isLane ? '/lane/id' : '/phase/id', 'The ID is already used.', 'duplicate-id');

        const index = command.index === undefined ? list.length : Math.max(0, Math.min(list.length, Math.floor(command.index)));

        list.splice(index, 0, { ...item });

        const result = replan({ model, pool: found.node, next, added: isLane ? new Set([item.id]) : undefined });

        if (!result.ok) return result;

        if (!isLane) return { ok: true, commands: result.commands, affected: result.affected, createdIds: [item.id] };

        const record = laneRecord(item.id, command.poolId, (item as { name: string }).name);
        const commands = result.commands.map((c) => c);
        const layout = layoutDiagramPool(next);
        const bounds = layout.lanes[index].bounds;
        const added: DiagramNodeRecord = {
            ...record,
            bounds: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height },
            container: { sizing: 'fixed', clip: true, ...((item as { collapsed?: boolean }).collapsed ? { collapsed: true } : {}) }
        };

        commands.push({ kind: 'add', collection: 'nodes', record: added });

        return { ok: true, commands, affected: [...result.affected, item.id], createdIds: [item.id] };
    };

    const planEntryUpdate = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'lane-update' | 'phase-update' }>): Plan => {
        const found = poolNode(model, command.poolId);

        if ('error' in found) return found.error;

        const next = JSON.parse(JSON.stringify(found.node.pool)) as DiagramPool;
        const isLane = command.kind === 'lane-update';
        const list = (isLane ? next.lanes : next.phases) as { id: string; name: string; size: number; minSize?: number; collapsed?: boolean }[];
        const entry = list.find((e) => e.id === command.id);

        if (!entry) return fail('/id', `The ${isLane ? 'lane' : 'phase'} does not exist in this pool.`, 'invalid-reference');

        const changes = (command.changes ?? {}) as Record<string, unknown>;
        const allowed = isLane ? ['name', 'size', 'minSize', 'collapsed'] : ['name', 'size', 'minSize'];

        for (const key of Object.keys(changes)) if (!allowed.includes(key)) return fail('/changes', `The ${isLane ? 'lane' : 'phase'} setting ${key} is not known.`);

        if ('collapsed' in changes && typeof changes['collapsed'] !== 'boolean') return fail('/changes/collapsed', 'collapsed must be true or false.');

        Object.assign(entry, changes);

        if (entry.collapsed === false) delete entry.collapsed;

        const result = replan({ model, pool: found.node, next });

        return result.ok ? { ok: true, commands: result.commands, affected: result.affected } : result;
    };

    const planOrder = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'lane-order' | 'phase-order' }>): Plan => {
        const found = poolNode(model, command.poolId);

        if ('error' in found) return found.error;

        const next = JSON.parse(JSON.stringify(found.node.pool)) as DiagramPool;
        const isLane = command.kind === 'lane-order';
        const list = (isLane ? next.lanes : next.phases) as { id: string }[];
        const given = [...(command.ids ?? [])];

        if (given.length !== list.length || new Set(given).size !== given.length || given.some((id) => !list.some((e) => e.id === id))) return fail('/ids', `List every ${isLane ? 'lane' : 'phase'} of the pool exactly once.`);

        const sorted = given.map((id) => list.find((e) => e.id === id)!);

        if (isLane) next.lanes = sorted as DiagramPool['lanes'];
        else next.phases = sorted as DiagramPool['phases'];

        if (given.every((id, i) => id === list[i].id)) return { ok: true, commands: [], affected: [] };

        const result = replan({ model, pool: found.node, next });

        return result.ok ? { ok: true, commands: result.commands, affected: result.affected } : result;
    };

    /** Nodes that would be left pointing at a removed record: links and attachments from outside the removal set. */
    const danglingReference = (model: Model, removed: ReadonlySet<string>): string | null => {
        for (const n of model.nodes) {
            if (removed.has(n.id)) continue;

            if (n.link?.nodeId !== undefined && removed.has(n.link.nodeId)) return `The page link of ${nameOf(n)} points into the removed content.`;

            if (n.attachment && removed.has(n.attachment.nodeId)) return `${nameOf(n)} is attached to the removed content.`;
        }

        return null;
    };

    const removalCommands = (model: Model, ids: ReadonlySet<string>): DiagramCommand[] => {
        const commands: DiagramCommand[] = [];

        for (const c of model.connectors) {
            const touches = (c.source.kind === 'node' && ids.has(c.source.nodeId)) || (c.target.kind === 'node' && ids.has(c.target.nodeId)) || (c.parentId !== undefined && ids.has(c.parentId));

            if (touches) commands.push({ kind: 'remove', collection: 'connectors', id: c.id });
        }

        // Children first, so no removal leaves a dangling parent for the dry run.
        const order = model.nodes
            .filter((n) => ids.has(n.id))
            .map((n) => n.id)
            .reverse();

        for (const id of order) commands.push({ kind: 'remove', collection: 'nodes', id });

        return commands;
    };

    const planLaneRemove = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'lane-remove' }>): Plan => {
        const found = poolNode(model, command.poolId);

        if ('error' in found) return found.error;

        const pool = found.node.pool!;
        const lane = pool.lanes.find((l) => l.id === command.id);

        if (!lane) return fail('/id', 'The lane does not exist in this pool.', 'invalid-reference');

        if (pool.lanes.length === 1) return fail('/id', 'The last lane cannot be removed; remove the pool instead.');

        const next = JSON.parse(JSON.stringify(pool)) as DiagramPool;

        next.lanes = next.lanes.filter((l) => l.id !== command.id);

        const occupied = hasContent(model, command.id);

        if (occupied && command.relocateTo !== undefined) {
            if (command.relocateTo === command.id || !next.lanes.some((l) => l.id === command.relocateTo)) return fail('/relocateTo', 'The destination must be another lane of the same pool.', 'invalid-reference');

            const dest = nodeMap(model).get(command.relocateTo)!;

            if (dest.container?.collapsed) return fail('/relocateTo', 'The destination lane is collapsed. Expand it first.');

            const relocate = new Map(model.nodes.filter((n) => n.parentId === command.id).map((n) => [n.id, command.relocateTo!]));
            const result = replan({ model, pool: found.node, next, relocate });

            if (!result.ok) return result;

            const commands = [...result.commands];

            for (const c of model.connectors) if (c.parentId === command.id) commands.push({ kind: 'update', collection: 'connectors', id: c.id, changes: { parentId: command.relocateTo } });

            commands.push({ kind: 'remove', collection: 'nodes', id: command.id });

            return { ok: true, commands, affected: result.affected };
        }

        if (occupied && !command.cascade) return fail('/relocateTo', 'The lane has content; choose another lane to receive it or remove it with `cascade`.');

        const removed = descendantsOf(model, [command.id]);

        if (occupied) {
            const dangling = danglingReference(model, removed);

            if (dangling) return fail('/id', dangling);
        }

        const result = replan({ model, pool: found.node, next, removed });

        if (!result.ok) return result;

        // Dropping a lane changes the layout of the others; the removed subtree is deleted around it.
        const commands = [...result.commands.filter((c) => !(c.kind === 'replace' && c.collection === 'nodes' && removed.has(c.record.id))), ...removalCommands(model, removed)];

        return { ok: true, commands, affected: result.affected };
    };

    const planPhaseRemove = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'phase-remove' }>): Plan => {
        const found = poolNode(model, command.poolId);

        if ('error' in found) return found.error;

        const pool = found.node.pool!;

        if (!pool.phases.some((p) => p.id === command.id)) return fail('/id', 'The phase does not exist in this pool.', 'invalid-reference');

        const next = JSON.parse(JSON.stringify(pool)) as DiagramPool;

        next.phases = next.phases.filter((p) => p.id !== command.id);

        // The last phase leaves its extent behind as the pool length.
        if (!next.phases.length) next.length = poolAlongExtent(pool);

        const assigned = model.nodes.filter((n) => n.phaseId === command.id && pool.lanes.some((l) => l.id === n.parentId));
        const phaseOf = new Map<string, string | null>();

        if (assigned.length) {
            if (command.relocateTo !== undefined) {
                if (command.relocateTo === command.id || !next.phases.some((p) => p.id === command.relocateTo)) return fail('/relocateTo', 'The destination must be another phase of the same pool.', 'invalid-reference');

                for (const n of assigned) phaseOf.set(n.id, command.relocateTo);
            } else if (command.clearMembership) for (const n of assigned) phaseOf.set(n.id, null);
            else return fail('/id', 'The phase has assigned content; relocate it or clear its membership.');
        }

        const result = replan({ model, pool: found.node, next, phaseOf });

        return result.ok ? { ok: true, commands: result.commands, affected: result.affected } : result;
    };

    const planRemove = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'remove' }>): Plan => {
        const found = poolNode(model, command.poolId);

        if ('error' in found) return found.error;

        if (command.cascade !== true) return fail('/cascade', 'Removing a pool removes its subtree; pass `cascade: true`.');

        const removed = descendantsOf(model, [command.poolId]);
        const dangling = danglingReference(model, removed);

        if (dangling) return fail('/poolId', dangling);

        return { ok: true, commands: removalCommands(model, removed), affected: [...removed] };
    };

    const planCreate = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'create' }>): Plan => {
        const node = command.node;

        if (!node || typeof node !== 'object' || !node.pool) return fail('/node', 'A pool needs a complete node record with a `pool`.');

        if (!isValidDiagramId(node.id)) return fail('/node/id', 'The pool needs a valid ID.', 'invalid-id');

        const invalid = checkPool(node.pool, '/node/pool');

        if (invalid) return { ok: false, diagnostics: [invalid] };

        const used = usedIds(model);
        const ids = [node.id, ...node.pool.lanes.map((l) => l.id), ...node.pool.phases.map((p) => p.id)];

        for (const id of ids) {
            if (used.has(id)) return fail('/node', `The ID ${id} is already used.`, 'duplicate-id');
        }

        if (new Set(ids).size !== ids.length) return fail('/node', 'Pool, lane and phase IDs must be unique.', 'duplicate-id');

        const layout = layoutDiagramPool(node.pool);
        const pool: DiagramNodeRecord = {
            ...(node as DiagramNodeRecord),
            type: node.type || 'pool',
            bounds: { x: node.bounds?.x ?? 0, y: node.bounds?.y ?? 0, width: layout.bounds.width, height: layout.bounds.height },
            rotation: node.rotation ?? 0,
            ports: node.ports ?? [],
            labels: node.labels ?? [],
            container: node.container ?? { sizing: 'fixed', clip: true }
        };
        const lanes = node.pool.lanes.map((lane, i): DiagramNodeRecord => {
            const b = layout.lanes[i].bounds;

            return {
                id: lane.id,
                type: 'lane',
                pageId: pool.pageId,
                layerId: pool.layerId,
                bounds: { x: b.x, y: b.y, width: b.width, height: b.height },
                rotation: 0,
                ports: [],
                labels: [],
                parentId: pool.id,
                laneOf: pool.id,
                container: { sizing: 'fixed', clip: true, ...(lane.collapsed ? { collapsed: true } : {}) },
                data: { title: lane.name }
            };
        });

        return {
            ok: true,
            commands: [pool, ...lanes].map((record): DiagramCommand => ({ kind: 'add', collection: 'nodes', record })),
            affected: [pool.id, ...lanes.map((l) => l.id)],
            createdIds: [pool.id]
        };
    };

    const planTransfer = (model: Model, command: Extract<DiagramSwimlaneCommand, { kind: 'transfer' }>): Plan => {
        const nodes = nodeMap(model);
        const scene = deps.getScene();
        const roots = selectionRoots(scene, command.ids ?? [], model).map((n) => n.id);

        if (!roots.length) return fail('/ids', 'No visible node to transfer.');

        for (const id of roots) {
            const rec = nodes.get(id)!;

            if (rec.laneOf !== undefined || rec.pool) return fail(`/${id}`, 'Pools and lanes cannot be transferred; only their content can.');

            if (rec.frame) return fail(`/${id}`, 'A visual frame has no owner to transfer.');
        }

        let parentId: string | null;
        let lane: Node | undefined;

        if (command.laneId !== undefined) {
            lane = nodes.get(command.laneId);

            if (!lane || lane.laneOf === undefined) return fail('/laneId', 'The destination is not a lane.', 'invalid-reference');

            parentId = lane.id;
        } else if (command.parentId === undefined) return fail('/parentId', 'Give a destination lane or a parent ID (null for page space).');
        else parentId = command.parentId;

        const parent = parentId ? nodes.get(parentId) : undefined;

        if (parentId && !parent) return fail('/parentId', 'The destination does not exist.', 'invalid-reference');

        if (parent && (!parent.container || parent.frame || parent.pool)) return fail('/parentId', 'The destination is not a container or a lane.');

        if (parent && !lane && parent.laneOf !== undefined) return fail('/parentId', 'Use `laneId` to enter a lane.');

        if (parent?.container?.collapsed) return fail('/parentId', 'The destination is collapsed. Expand it first.');

        const moved = descendantsOf(model, roots);

        if (parentId && moved.has(parentId)) return fail('/parentId', 'A node cannot become a child of itself or its own descendant.', 'ownership-cycle');

        const first = nodes.get(roots[0])!;
        const pageId = command.pageId ?? parent?.pageId ?? first.pageId;

        if (!model.pages.some((p) => p.id === pageId)) return fail('/pageId', 'The destination page does not exist.', 'invalid-reference');

        if (parent && parent.pageId !== pageId) return fail('/pageId', 'The destination is on another page.');

        const layerId = command.layerId ?? parent?.layerId ?? (first.pageId === pageId ? first.layerId : model.layers.find((l) => l.pageId === pageId)?.id);
        const layer = model.layers.find((l) => l.id === layerId);

        if (!layer || layer.pageId !== pageId) return fail('/layerId', 'The layer does not exist on the destination page.', 'invalid-reference');

        if (layer.locked) return fail('/layerId', 'The destination layer is locked.');

        if (parent && parent.layerId !== layer.id) return fail('/layerId', 'The destination owner is on another layer.');

        if (command.phaseId !== undefined) {
            const pool = lane ? nodes.get(lane.laneOf!)?.pool : undefined;

            if (!pool?.phases.some((p) => p.id === command.phaseId)) return fail('/phaseId', 'The phase does not exist in the destination pool.', 'invalid-reference');
        }

        const crossesPage = roots.some((id) => nodes.get(id)!.pageId !== pageId);
        const commands: DiagramCommand[] = [];
        const movedConnectors = new Set<string>();

        if (crossesPage) {
            for (const c of model.connectors) {
                const ends = [c.source, c.target].map((e) => e.kind === 'node' && moved.has(e.nodeId));
                const owned = c.parentId !== undefined && moved.has(c.parentId);

                if (owned || (ends[0] && ends[1])) movedConnectors.add(c.id);
                else if (ends[0] || ends[1]) return fail(`/${c.id}`, 'A connector cannot connect nodes on different pages.');
            }

            for (const n of model.nodes) {
                if (n.link?.nodeId !== undefined && moved.has(n.link.nodeId) && n.link.pageId !== pageId) commands.push({ kind: 'update', collection: 'nodes', id: n.id, changes: { link: { pageId, nodeId: n.link.nodeId } } });
            }
        }

        const space = spaceOf(parentId);
        let delta: DiagramPoint = { x: 0, y: 0 };
        const frames = new Map<string, { x: number; y: number; rotation: number }>();

        for (const id of roots) {
            const frame = rebaseNode(id, space);

            if (!frame) return fail(`/${id}`, 'The node cannot be rebased into the destination.');

            frames.set(id, frame);
        }

        if (command.position !== undefined) {
            if (!isFiniteNumber(command.position.x) || !isFiniteNumber(command.position.y)) return fail('/position', 'The position must be finite.', 'invalid-geometry');

            const base = frames.get(roots[0])!;

            delta = { x: command.position.x - base.x, y: command.position.y - base.y };
        }

        const targetLane = lane;
        const pool = targetLane ? nodes.get(targetLane.laneOf!)!.pool! : undefined;
        const layout = pool ? layoutDiagramPool(pool) : undefined;
        const laneLayout = layout && targetLane && pool ? layout.lanes[pool.lanes.findIndex((l) => l.id === targetLane.id)] : undefined;

        for (const id of roots) {
            const rec = nodes.get(id)!;
            const frame = frames.get(id)!;
            const bounds = { x: clean(frame.x + delta.x), y: clean(frame.y + delta.y), width: rec.bounds.width, height: rec.bounds.height };
            const record = { ...(rec as DiagramNodeRecord), bounds, rotation: frame.rotation, pageId, layerId: layer.id } as DiagramNodeRecord;

            if (parentId) record.parentId = parentId;
            else delete record.parentId;

            if (command.phaseId !== undefined) record.phaseId = command.phaseId;
            else delete record.phaseId;

            if (laneLayout && !targetLane!.container?.collapsed) {
                const size = effectiveSize(rec);
                const content = { x: laneLayout.content.x - laneLayout.bounds.x, y: laneLayout.content.y - laneLayout.bounds.y, width: laneLayout.content.width, height: laneLayout.content.height };
                const extent = rotatedExtent({ x: bounds.x + (rec.bounds.width - size.width) / 2, y: bounds.y + (rec.bounds.height - size.height) / 2, width: size.width, height: size.height }, record.rotation);

                if (extent.x < content.x - EPS || extent.y < content.y - EPS || extent.x + extent.width > content.x + content.width + EPS || extent.y + extent.height > content.y + content.height + EPS) {
                    return fail(`/${id}`, `The content ${nameOf(rec)} does not fit in the lane ${nameOf(targetLane!)}.`, 'invalid-geometry');
                }

                if (command.phaseId !== undefined && pool) {
                    const start = phaseStart(pool, command.phaseId)!;
                    const phase = pool.phases.find((p) => p.id === command.phaseId)!;
                    const horizontal = pool.orientation !== 'vertical';
                    const along = horizontal ? [extent.x, extent.x + extent.width] : [extent.y, extent.y + extent.height];

                    if (along[0] < start - EPS || along[1] > start + phase.size + EPS) return fail(`/${id}`, `The content ${nameOf(rec)} does not fit in the phase ${phase.name}.`, 'invalid-geometry');
                }
            }

            commands.push({ kind: 'replace', collection: 'nodes', record });
        }

        if (crossesPage) {
            for (const id of moved) {
                if (roots.includes(id)) continue;

                const rec = nodes.get(id)!;
                const rootOf = roots.find((r) => descendantsOf(model, [r]).has(id))!;

                commands.push({ kind: 'update', collection: 'nodes', id, changes: { pageId, layerId: rec.layerId === nodes.get(rootOf)!.layerId ? layer.id : rec.layerId } });
            }

            for (const id of movedConnectors) {
                const c = model.connectors.find((x) => x.id === id) as DiagramReadonly<DiagramConnectorRecord>;

                commands.push({ kind: 'update', collection: 'connectors', id, changes: { pageId, layerId: layer.id } });
                void c;
            }
        }

        return { ok: true, commands, affected: [...roots] };
    };

    const plan = (command: DiagramSwimlaneCommand): Plan => {
        const model = store.getSnapshot();

        switch (command?.kind) {
            case 'create':
                return planCreate(model, command);
            case 'update':
                return planUpdate(model, command);
            case 'lane-insert':
            case 'phase-insert':
                return planInsert(model, command);
            case 'lane-update':
            case 'phase-update':
                return planEntryUpdate(model, command);
            case 'lane-order':
            case 'phase-order':
                return planOrder(model, command);
            case 'lane-remove':
                return planLaneRemove(model, command);
            case 'phase-remove':
                return planPhaseRemove(model, command);
            case 'remove':
                return planRemove(model, command);
            case 'transfer':
                return planTransfer(model, command);
            default:
                return fail('/kind', 'The swimlane command is not known.');
        }
    };

    /** Policy of one command: read-only state and the records and layers it touches. */
    const permission = (command: DiagramSwimlaneCommand): DiagramEditAvailability => {
        const base = policy.base();

        if (!base.available) return base;

        switch (command?.kind) {
            case 'create':
                return command.node?.layerId ? policy.layer(command.node.layerId, 'receive content') : AVAILABLE;
            case 'transfer': {
                const sources = policy.records([...(command.ids ?? [])], 'structure', { descendants: true });
                const destination = command.laneId ?? command.parentId;
                const owner = destination ? policy.records([destination], 'structure', { ignoreLayout: true }) : AVAILABLE;
                const layer = command.layerId ? policy.layer(command.layerId, 'receive content') : AVAILABLE;

                return combineAvailability(sources, owner, layer);
            }
            default: {
                const poolId = (command as { poolId?: string } | undefined)?.poolId;

                return poolId ? policy.records([poolId], 'structure') : AVAILABLE;
            }
        }
    };

    const evaluate = (command: DiagramSwimlaneCommand): { availability: DiagramEditAvailability; plan: Plan | null } => {
        if (disposed) return { availability: denied(diag('disposed', '', 'The swimlane editor is disposed.')), plan: null };

        const allowed = permission(command);

        if (!allowed.available) return { availability: allowed, plan: null };

        const planned = plan(command);

        if (planned.ok === false) return { availability: denied(planned.diagnostics), plan: planned };

        const validation = planned.commands.length ? store.validateCommands(planned.commands) : [];

        return { availability: validation.length ? denied([...validation]) : AVAILABLE, plan: planned };
    };

    const commit = (planned: Extract<Plan, { ok: true }>, id: string, command: DiagramSwimlaneCommand): DiagramTransactionResult => {
        if (!planned.commands.length) return resultOf('noop', id, store.revision);

        const result = store.transact({ id, origin: deps.origin(), commands: planned.commands });
        const final: DiagramTransactionResult = planned.createdIds?.length && (result.status === 'committed' || result.status === 'pending') ? ({ ...result, createdIds: planned.createdIds } as DiagramTransactionResult) : result;

        if (result.status === 'pending') pendingId = id;

        setState({
            status: result.status === 'committed' ? 'committed' : result.status === 'pending' ? 'pending' : 'rejected',
            command,
            scene: null,
            affectedIds: planned.affected,
            result: final
        });
        deps.onResult?.(final, command);

        return final;
    };

    const stopCommits = store.subscribeCommits((event) => {
        if (disposed || pendingId === null || event.id !== pendingId) return;

        pendingId = null;

        if (state.status === 'pending') setState({ ...(state as DiagramSwimlaneState), status: 'committed' });
    });

    const preview = (planned: Extract<Plan, { ok: true }>): DiagramReadonly<DiagramSwimlaneState['scene']> => {
        const model = applyCommands(store.getSnapshot(), planned.commands);
        const scene = createDiagramScene(model, deps.getPageId());

        return scene.ok === true ? scene.value : null;
    };

    const GESTURES = new Set(['lane-update', 'lane-order', 'phase-update', 'phase-order', 'transfer', 'update']);

    const sameTarget = (a: DiagramSwimlaneCommand, b: DiagramSwimlaneCommand): boolean => {
        if (a.kind !== b.kind) return false;

        if (a.kind === 'transfer' && b.kind === 'transfer') return a.ids.length === b.ids.length && a.ids.every((id, i) => id === b.ids[i]);

        const ax = a as { poolId?: string; id?: string };
        const bx = b as { poolId?: string; id?: string };

        return ax.poolId === bx.poolId && ax.id === bx.id;
    };

    const editor: DiagramSwimlaneEditor = {
        getSnapshot: () => state,

        subscribe(listener) {
            const off = emitter.subscribe(listener);

            return () => {
                off();

                return true;
            };
        },

        commandAvailability: (command) => evaluate(command).availability,
        availability: (command) => evaluate(command).availability,

        historyAvailability(direction) {
            if (policy.readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

            return policy.patches(store.inspectHistory(direction));
        },

        hit(point, tolerance = 4) {
            const scene = deps.getScene();
            let found: DiagramPoolHit | null = null;

            for (const id of scene.orderedIds) {
                const sn = scene.nodes.get(id);
                const rec = sn && !sn.hidden ? store.getRecord('nodes', id) : undefined;

                if (!sn || !rec?.pool) continue;

                const inv = invertMatrix(sn.transform);

                if (!inv) continue;

                const hit = hitDiagramPool(rec.pool, id, applyMatrix(inv, point), tolerance);

                if (hit) found = hit;
            }

            return found;
        },

        transferAt(ids, point) {
            const model = store.getSnapshot();
            const hit = editor.hit(point, 0);
            const first = ids[0] ? model.nodes.find((n) => n.id === ids[0]) : undefined;

            if (!first) return null;

            const fromLane = first.parentId !== undefined && model.nodes.find((n) => n.id === first.parentId)?.laneOf !== undefined;

            if (!hit || (hit.kind !== 'lane-content' && hit.kind !== 'lane-header')) return fromLane ? { kind: 'transfer', ids: [...ids], parentId: null } : null;

            const laneScene = deps.getScene().nodes.get(hit.id);
            const inv = laneScene ? invertMatrix(laneScene.transform) : null;
            const size = deps.getScene().nodes.get(first.id)?.localBounds;
            const local = inv ? applyMatrix(inv, point) : null;

            return {
                kind: 'transfer',
                ids: [...ids],
                laneId: hit.id,
                ...(hit.phaseId !== undefined ? { phaseId: hit.phaseId } : {}),
                ...(local ? { position: { x: clean(local.x - (size?.width ?? first.bounds.width) / 2), y: clean(local.y - (size?.height ?? first.bounds.height) / 2) } } : {})
            };
        },

        execute(command) {
            const id = deps.nextId('tx');
            const { availability, plan: planned } = evaluate(command);

            if (!availability.available || !planned || planned.ok === false) {
                const result = rejection(id, store.revision, availability.diagnostics);

                setState({ status: 'rejected', command, scene: null, affectedIds: [], result });
                deps.onResult?.(result, command);

                return result;
            }

            return commit(planned, id, command);
        },

        begin(command) {
            const id = deps.nextId('swimlane');

            if (running) editor.cancel();

            if (!GESTURES.has(command?.kind)) return rejection(id, store.revision, diag('invalid-command', '/kind', 'This command has no gesture; use execute.'));

            const { availability, plan: planned } = evaluate(command);

            if (!availability.available || !planned || planned.ok === false) {
                setState({ status: 'rejected', command, scene: null, affectedIds: [], result: null });

                return rejection(id, store.revision, availability.diagnostics);
            }

            running = { token: id, command };
            setState({ status: 'preview', command, scene: preview(planned), affectedIds: planned.affected, result: null });

            return resultOf('pending', id, store.revision);
        },

        update(command, ownerId) {
            const run = running;

            if (!run || (ownerId !== undefined && ownerId !== run.token)) return rejection(deps.nextId('swimlane'), store.revision, diag('invalid-command', '', 'No swimlane gesture is in progress.'));

            if (!sameTarget(run.command, command)) return rejection(run.token, store.revision, diag('invalid-command', '/kind', 'A gesture keeps its command kind and target.'));

            const { availability, plan: planned } = evaluate(command);

            if (!availability.available || !planned || planned.ok === false) {
                // The preview is lost at an invalid target and recovers at a valid one.
                setState({ status: 'preview', command: null, scene: null, affectedIds: [], result: null });

                return rejection(run.token, store.revision, availability.diagnostics);
            }

            run.command = command;
            setState({ status: 'preview', command, scene: preview(planned), affectedIds: planned.affected, result: null });

            return resultOf('pending', run.token, store.revision);
        },

        finish(ownerId) {
            const run = running;

            if (!run || (ownerId !== undefined && ownerId !== run.token)) return rejection(deps.nextId('swimlane'), store.revision, diag('invalid-command', '', 'No swimlane gesture is in progress.'));

            running = null;

            const command = state.command as DiagramSwimlaneCommand | null;

            if (!command) {
                setState({ status: 'cancelled', command: null, scene: null, affectedIds: [], result: null });

                return resultOf('cancelled', run.token, store.revision);
            }

            const { availability, plan: planned } = evaluate(command);

            if (!availability.available || !planned || planned.ok === false) {
                const result = rejection(run.token, store.revision, availability.diagnostics);

                setState({ status: 'cancelled', command, scene: null, affectedIds: [], result });
                deps.onResult?.(result, command);

                return result;
            }

            return commit(planned, run.token, command);
        },

        cancel(ownerId) {
            if (ownerId !== undefined && running && running.token !== ownerId) return;

            if (running) {
                running = null;
                setState({ status: 'cancelled', command: null, scene: null, affectedIds: [], result: null });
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
