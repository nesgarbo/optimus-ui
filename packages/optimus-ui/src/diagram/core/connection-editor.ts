/**
 * The connection editor: creating, reconnecting and reshaping connectors with previews, rules, optional application approval, and one
 * atomic transaction per accepted edit. Handles describe what a selected connector exposes (endpoints, bends, insertions, orthogonal
 * segments and Bezier controls); `handleCommand` is the portable construction a custom control can use instead of dragging.
 *
 * @module diagram/core/connection-editor
 */
import type {
    DiagramBounds,
    DiagramCommand,
    DiagramConnectionCommand,
    DiagramConnectionEditor,
    DiagramConnectionHandle,
    DiagramConnectionOptions,
    DiagramConnectionPathType,
    DiagramConnectionPickOptions,
    DiagramConnectionRequest,
    DiagramConnectionState,
    DiagramConnectorRecord,
    DiagramEditAvailability,
    DiagramEndpoint,
    DiagramModel,
    DiagramNodeRecord,
    DiagramOrigin,
    DiagramPoint,
    DiagramReadonly,
    DiagramSceneCache,
    DiagramSceneConnector,
    DiagramStore,
    DiagramStoreDiagnostic,
    DiagramTransactionResult
} from '@openng/optimus-ui/types/diagram';
import { checkConnection } from './connection-editor-rules';
import { compositeAvailability, isCompositeInsertion, planComposite } from './connection-composite';
import type { EditPolicy } from './editor-policy';
import { applyMatrix, distance, IDENTITY_MATRIX, invertMatrix, boundsFromPoints } from './geometry';
import { createDiagramId } from './ids';
import { createDiagramPath, diagramPathBounds, flattenDiagramPath } from './routing-path';
import { diagramShapeBoundaryPoint } from './shapes';
import { AVAILABLE, combineAvailability, denied, diag, Emitter, freeze, isFinitePoint } from './session-support';

export interface ConnectionEditorDeps {
    store: DiagramStore;
    getScene: () => DiagramSceneCache;
    policy: EditPolicy;
    nextId: (kind: string) => string;
    origin: () => DiagramOrigin;
    getPageId: () => string;
    getActiveLayerId?: () => string | undefined;
    onCreated?: (ids: readonly string[]) => void;
    /** Called whenever the observable state changed. */
    onChange?: () => void;
    subscribePolicyChanges?: (listener: () => void) => () => void;
    options?: DiagramConnectionOptions;
    connectionType?: DiagramConnectionPathType;
}

type Model = DiagramReadonly<DiagramModel>;
type State = DiagramReadonly<DiagramConnectionState>;

const IDLE: DiagramConnectionState = { status: 'idle', request: null, preview: null, diagnostics: [], result: null };

/** Legs shorter than this (world units) get a de-emphasized insertion handle. */
const COMPACT_LEG = 24;

interface ParsedHandle {
    connectorId: string;
    kind: DiagramConnectionHandle['kind'];
    index: number;
}

const parseHandle = (id: string): ParsedHandle | null => {
    const m = /^(.*):(source|target|waypoint|insertion|segment|control1|control2):(\d+)$/.exec(id);

    return m ? { connectorId: m[1], kind: m[2] as ParsedHandle['kind'], index: Number(m[3]) } : null;
};

export const connectionHandleId = (connectorId: string, kind: DiagramConnectionHandle['kind'], index = 0) => `${connectorId}:${kind}:${index}`;

export function createDiagramConnectionEditor(deps: ConnectionEditorDeps): DiagramConnectionEditor {
    const { store, policy } = deps;
    const emitter = new Emitter<State>();
    let options: DiagramConnectionOptions = deps.options ?? {};
    let connectionType: DiagramConnectionPathType = deps.connectionType ?? 'polyline';
    let state: State = freeze({ ...IDLE });
    let disposed = false;
    let command: DiagramReadonly<DiagramConnectionCommand> | null = null;

    // The gesture that owns the preview: a new connection, a moved endpoint, or a handle edit.
    type Gesture =
        | { kind: 'create'; source: DiagramEndpoint; target: DiagramEndpoint | null; pointer: DiagramPoint | null; revision: number }
        | { kind: 'reconnect'; id: string; end: 'source' | 'target'; fixed: DiagramEndpoint; target: DiagramEndpoint | null; pointer: DiagramPoint | null; revision: number }
        | { kind: 'handle'; handleId: string; parsed: ParsedHandle; last: DiagramConnectionCommand | null; revision: number };
    let gesture: Gesture | null = null;

    const set = (next: Omit<DiagramConnectionState, never>, cmd?: DiagramReadonly<DiagramConnectionCommand> | null): State => {
        state = freeze(next as DiagramConnectionState);

        if (cmd !== undefined) command = cmd;

        emitter.emit(state);
        deps.onChange?.();

        return state;
    };

    const settled = (status: DiagramConnectionState['status'], diagnostics: readonly DiagramStoreDiagnostic[] = [], result: DiagramTransactionResult | null = null, request: DiagramConnectionState['request'] = null): State => {
        gesture = null;

        return set({ status, request, preview: null, diagnostics, result }, null);
    };

    const model = (): Model => store.getSnapshot();
    const scene = () => deps.getScene();
    const spaceOf = (parentId: string | undefined) => (parentId ? (scene().nodes.get(parentId)?.transform ?? IDENTITY_MATRIX) : IDENTITY_MATRIX);
    const toLocal = (world: DiagramPoint, parentId?: string): DiagramPoint => {
        const inv = invertMatrix(spaceOf(parentId));
        const p = inv ? applyMatrix(inv, world) : world;

        return { x: Math.round(p.x * 1e9) / 1e9 || 0, y: Math.round(p.y * 1e9) / 1e9 || 0 };
    };
    const toWorld = (local: DiagramPoint, parentId?: string): DiagramPoint => applyMatrix(spaceOf(parentId), local);

    // Geometry of the preview

    const endpointWorld = (endpoint: DiagramEndpoint, toward: DiagramPoint, parentId?: string): DiagramPoint => {
        if (endpoint.kind === 'point') return toWorld(endpoint.point, parentId);

        const node = scene().nodes.get(endpoint.nodeId);

        if (!node) return toward;

        if (endpoint.portId !== undefined) {
            const port = node.ports.find((p) => p.id === endpoint.portId);

            if (port) return port.position;
        }

        const inv = invertMatrix(node.transform);
        const local = inv ? applyMatrix(inv, toward) : { x: node.localBounds.width / 2, y: node.localBounds.height / 2 };

        return applyMatrix(node.transform, diagramShapeBoundaryPoint(node.shape, node.localBounds.width, node.localBounds.height, local));
    };

    const centerOf = (endpoint: DiagramEndpoint): DiagramPoint | null => {
        if (endpoint.kind === 'point') return endpoint.point;

        const n = scene().nodes.get(endpoint.nodeId);

        return n ? applyMatrix(n.transform, n.rotationOrigin) : null;
    };

    const synthesize = (id: string, source: DiagramPoint, target: DiagramPoint, kind: DiagramConnectionPathType, extra: Partial<DiagramSceneConnector> = {}): DiagramSceneConnector => {
        const path = createDiagramPath(source, target, { kind, waypoints: extra.authoredWaypoints as DiagramPoint[] | undefined });
        const page = deps.getPageId();

        return { id, pageId: page, layerId: '', source, target, authoredWaypoints: [], decorations: [], path, worldBounds: diagramPathBounds(path), labels: [], ...extra };
    };

    const previewCreate = (g: Extract<Gesture, { kind: 'create' | 'reconnect' }>): DiagramSceneConnector | null => {
        const fixed = g.kind === 'create' ? g.source : g.fixed;
        const moving = g.target ?? (g.pointer ? ({ kind: 'point', point: g.pointer } as DiagramEndpoint) : null);

        if (!moving) return null;

        const fixedCenter = centerOf(fixed) ?? g.pointer ?? { x: 0, y: 0 };
        const movingCenter = moving.kind === 'point' ? moving.point : (centerOf(moving) ?? fixedCenter);
        const a = endpointWorld(fixed, movingCenter);
        // A body endpoint docks toward the opposite end, so the preview does not jump between the two centers.
        const b = endpointWorld(moving, fixedCenter);
        const isSource = g.kind === 'create' || g.end === 'source';

        return synthesize(
            g.kind === 'reconnect' ? g.id : '__preview__',
            isSource ? a : b,
            isSource ? b : a,
            g.kind === 'reconnect' ? ((model().connectors.find((c) => c.id === g.id)?.type as DiagramConnectionPathType) ?? connectionType) : connectionType
        );
    };

    // Policy and rules

    const idsOf = (c: DiagramConnectionCommand): { records: string[]; nodes: string[]; operation: 'connect' | 'reconnect' | 'path' | 'ports' | 'labels' } => {
        const nodes = (e: DiagramEndpoint) => (e.kind === 'node' ? [e.nodeId] : []);

        if (isCompositeInsertion(c)) return { records: [], nodes: [], operation: 'connect' };

        switch (c.kind) {
            case 'create':
                return { records: [], nodes: [...nodes(c.connector.source), ...nodes(c.connector.target)], operation: 'connect' };
            case 'reconnect':
                return { records: [c.id], nodes: nodes(c.endpoint), operation: 'reconnect' };
            case 'port':
                return { records: [c.nodeId], nodes: [], operation: 'ports' };
            case 'describe':
                return { records: [c.id], nodes: c.endpoints ? [...nodes(c.endpoints.source), ...nodes(c.endpoints.target)] : [], operation: c.endpoints ? 'reconnect' : c.labels ? 'labels' : 'path' };
            case 'notation':
                return { records: [], nodes: [], operation: 'path' };
            default:
                return { records: [c.id], nodes: [], operation: 'path' };
        }
    };

    const permission = (c: DiagramConnectionCommand): DiagramEditAvailability => {
        const base = policy.base();

        if (!base.available) return base;

        const { records, nodes, operation } = idsOf(c);
        const parts: DiagramEditAvailability[] = [];

        if (records.length) parts.push(policy.records(records, operation === 'ports' ? 'ports' : operation));

        if (nodes.length) parts.push(policy.records(nodes, 'connect'));

        if (c.kind === 'create') parts.push(policy.layer(c.connector.layerId, 'connect'));

        if (isCompositeInsertion(c)) parts.push(compositeAvailability(c, policy));

        return combineAvailability(AVAILABLE, ...parts);
    };

    const endpointsOf = (c: DiagramConnectionCommand): { source: DiagramEndpoint; target: DiagramEndpoint; exclude?: string } | null => {
        const m = model();

        if (c.kind === 'create') return { source: c.connector.source, target: c.connector.target };

        if (c.kind === 'reconnect') {
            const rec = m.connectors.find((x) => x.id === c.id);

            if (!rec) return null;

            return { source: c.end === 'source' ? c.endpoint : (rec.source as DiagramEndpoint), target: c.end === 'target' ? c.endpoint : (rec.target as DiagramEndpoint), exclude: c.id };
        }

        if (c.kind === 'describe' && c.endpoints) return { source: c.endpoints.source, target: c.endpoints.target, exclude: c.id };

        return null;
    };

    // Translation of a command into store commands

    const plan = (c: DiagramConnectionCommand): { ok: true; commands: DiagramCommand[]; createdIds?: string[] } | { ok: false; diagnostics: DiagramStoreDiagnostic[] } => {
        const m = model();
        const bad = (path: string, message: string, code: DiagramStoreDiagnostic['code'] = 'invalid-command') => ({ ok: false as const, diagnostics: [diag(code, path, message)] });
        const connector = (id: string) => m.connectors.find((x) => x.id === id);

        if (isCompositeInsertion(c)) return planComposite(c, deps.getPageId());

        switch (c?.kind) {
            case 'create': {
                const r = c.connector;

                if (!r || typeof r.id !== 'string') return bad('/connector', 'The connector record is not complete.');

                if (r.pageId !== deps.getPageId()) return bad('/connector/pageId', 'The connector must be on the session page.');

                return { ok: true, commands: [{ kind: 'add', collection: 'connectors', record: r }], createdIds: [r.id] };
            }
            case 'reconnect': {
                const rec = connector(c.id);

                if (!rec) return bad('/id', 'The connector does not exist.', 'invalid-reference');

                if (c.end !== 'source' && c.end !== 'target') return bad('/end', 'The end must be source or target.');

                if (c.endpoint?.kind === 'point' && !isFinitePoint(c.endpoint.point)) return bad('/endpoint', 'The point must be finite.');

                return { ok: true, commands: [{ kind: 'update', collection: 'connectors', id: c.id, changes: { [c.end]: c.endpoint } }] };
            }
            case 'path': {
                const rec = connector(c.id);

                if (!rec) return bad('/id', 'The connector does not exist.', 'invalid-reference');

                if (c.waypoints && !c.waypoints.every(isFinitePoint)) return bad('/waypoints', 'The waypoints must be finite.');

                if (c.controls && (!isFinitePoint(c.controls.control1) || !isFinitePoint(c.controls.control2))) return bad('/controls', 'The controls must be finite.');

                const next: Record<string, unknown> = { ...rec };

                if (c.type !== undefined) next['type'] = c.type;

                if (c.waypoints !== undefined) next['waypoints'] = c.waypoints;

                if (c.controls === null) delete next['controls'];
                else if (c.controls !== undefined) next['controls'] = c.controls;

                if (next['controls'] && (next['waypoints'] as unknown[]).length) return bad('/controls', 'Explicit controls need a single span, without waypoints.');

                return { ok: true, commands: [{ kind: 'replace', collection: 'connectors', record: next as unknown as DiagramConnectorRecord }] };
            }
            case 'adorn': {
                const rec = connector(c.id);

                if (!rec) return bad('/id', 'The connector does not exist.', 'invalid-reference');

                const next: Record<string, unknown> = { ...rec };

                if (c.adornment === null) delete next['midpointAdornment'];
                else if (c.adornment !== undefined) next['midpointAdornment'] = c.adornment;

                if (c.notation) next['extensions'] = { ...(rec.extensions ?? {}), primeuiNotation: c.notation };

                return { ok: true, commands: [{ kind: 'replace', collection: 'connectors', record: next as unknown as DiagramConnectorRecord }] };
            }
            case 'describe': {
                const rec = connector(c.id);

                if (!rec) return bad('/id', 'The connector does not exist.', 'invalid-reference');

                const next: Record<string, unknown> = { ...rec };

                if (c.endpoints) {
                    next['source'] = c.endpoints.source;
                    next['target'] = c.endpoints.target;
                }

                if (c.notation) next['extensions'] = { ...(rec.extensions ?? {}), primeuiNotation: c.notation };

                if (c.labels) next['labels'] = c.labels;

                if (c.appearance) {
                    for (const key of ['sourceDecorator', 'targetDecorator', 'strokeDash', 'lineCap'] as const) {
                        if (!(key in c.appearance)) continue;

                        if (c.appearance[key] === undefined) delete next[key];
                        else next[key] = c.appearance[key];
                    }
                }

                return { ok: true, commands: [{ kind: 'replace', collection: 'connectors', record: next as unknown as DiagramConnectorRecord }] };
            }
            case 'decorate': {
                const rec = connector(c.id);

                if (!rec) return bad('/id', 'The connector does not exist.', 'invalid-reference');

                if (c.end !== 'source' && c.end !== 'target') return bad('/end', 'The end must be source or target.');

                const key = c.end === 'source' ? 'sourceDecorator' : 'targetDecorator';
                const next: Record<string, unknown> = { ...rec };

                if (c.decorator === null) delete next[key];
                else next[key] = c.decorator;

                return { ok: true, commands: [{ kind: 'replace', collection: 'connectors', record: next as unknown as DiagramConnectorRecord }] };
            }
            case 'port':
                return planPort(c);
            case 'notation':
                if (!store.hasNotationModule(c.moduleId)) return bad('/moduleId', 'The notation module is not installed.', 'invalid-reference');

                return { ok: true, commands: c.commands };
            default:
                return bad('/kind', 'The connection command is not known.');
        }
    };

    const planPort = (c: Extract<DiagramConnectionCommand, { kind: 'port' }>) => {
        const m = model();
        const node = m.nodes.find((n) => n.id === c.nodeId) as DiagramReadonly<DiagramNodeRecord> | undefined;
        const bad = (path: string, message: string) => ({ ok: false as const, diagnostics: [diag('invalid-command', path, message)] });

        if (!node) return { ok: false as const, diagnostics: [diag('invalid-reference', '/nodeId', 'The node does not exist.')] };

        const existing = node.ports.find((p) => p.id === c.portId);
        const touching = m.connectors.filter((x) => (x.source.kind === 'node' && x.source.nodeId === node.id && x.source.portId === c.portId) || (x.target.kind === 'node' && x.target.nodeId === node.id && x.target.portId === c.portId));
        const commands: DiagramCommand[] = [];

        if (c.replacement) {
            if (!existing) return { ok: true as const, commands: [{ kind: 'update', collection: 'nodes', id: node.id, changes: { ports: [...node.ports, c.replacement] as never } } as DiagramCommand] };

            if (c.replacement.capacity !== undefined && touching.length > c.replacement.capacity) return bad('/replacement/capacity', 'The port already has more attachments than the new capacity.');

            commands.push({ kind: 'update', collection: 'nodes', id: node.id, changes: { ports: node.ports.map((p) => (p.id === c.portId ? c.replacement! : p)) as never } });

            // A renamed port keeps its connectors by following the new ID.
            if (c.replacement.id !== c.portId) {
                for (const x of touching) {
                    const rewrite = (e: DiagramReadonly<DiagramConnectorRecord>['source']) => (e.kind === 'node' && e.nodeId === node.id && e.portId === c.portId ? ({ ...e, portId: c.replacement!.id } as DiagramEndpoint) : (e as DiagramEndpoint));

                    commands.push({ kind: 'update', collection: 'connectors', id: x.id, changes: { source: rewrite(x.source), target: rewrite(x.target) } });
                }
            }

            return { ok: true as const, commands };
        }

        if (!existing) return { ok: false as const, diagnostics: [diag('invalid-reference', '/portId', 'The port does not exist.')] };

        const policyName = c.policy ?? 'reject';

        if (touching.length && policyName === 'reject') return bad('/policy', 'Connectors end on this port; choose `detach` or `delete`.');

        for (const x of touching) {
            if (policyName === 'delete') commands.push({ kind: 'remove', collection: 'connectors', id: x.id });
            else {
                const detach = (e: DiagramReadonly<DiagramConnectorRecord>['source']) => (e.kind === 'node' && e.nodeId === node.id && e.portId === c.portId ? ({ kind: 'node', nodeId: node.id } as DiagramEndpoint) : (e as DiagramEndpoint));

                commands.push({ kind: 'update', collection: 'connectors', id: x.id, changes: { source: detach(x.source), target: detach(x.target) } });
            }
        }

        // Connectors go first so that the final graph validates after every step.
        commands.push({ kind: 'update', collection: 'nodes', id: node.id, changes: { ports: node.ports.filter((p) => p.id !== c.portId) as never } });

        return { ok: true as const, commands };
    };

    /** The whole pipeline up to (not including) approval and commit. */
    const evaluate = (c: DiagramConnectionCommand): { availability: DiagramEditAvailability; commands: DiagramCommand[]; createdIds?: string[] } => {
        if (disposed) return { availability: denied(diag('disposed', '', 'The connection editor is disposed.')), commands: [] };

        const allowed = permission(c);

        if (!allowed.available) return { availability: allowed, commands: [] };

        const ends = endpointsOf(c);

        if (ends) {
            const rules = checkConnection(model(), options, ends.source, ends.target, { excludeConnectorId: ends.exclude, pageId: deps.getPageId() });

            if (rules.length) return { availability: denied(rules), commands: [] };
        }

        const planned = plan(c);

        if (planned.ok === false) return { availability: denied(planned.diagnostics), commands: [] };

        const validation = store.validateCommands(planned.commands);

        return { availability: validation.length ? denied([...validation]) : AVAILABLE, commands: planned.commands, createdIds: planned.createdIds };
    };

    // Commit

    const commit = (c: DiagramConnectionCommand, request: DiagramConnectionState['request']): State => {
        const { availability, commands, createdIds } = evaluate(c);

        // The editor's own commit must not look like a foreign change to the gesture it ends.
        gesture = null;

        if (!availability.available) return settled('rejected', availability.diagnostics, null, request);

        if (!commands.length) return settled('committed', [], { status: 'noop', transactionId: deps.nextId('tx'), revision: store.revision, diagnostics: [] }, request);

        const result = store.transact({ id: deps.nextId('tx'), origin: deps.origin(), commands });

        if (result.status === 'committed' && createdIds?.length) deps.onCreated?.(createdIds);

        const status = result.status === 'committed' || result.status === 'noop' ? 'committed' : result.status === 'pending' ? 'pending-store' : result.status === 'stale' ? 'stale' : result.status === 'cancelled' ? 'cancelled' : 'rejected';

        return settled(status, result.diagnostics, result, request);
    };

    /** Applies the approval policy: a request waits for `resolve`, anything else commits at once. */
    const submit = (c: DiagramConnectionCommand): State => {
        const { availability } = evaluate(c);

        if (!availability.available) return settled('rejected', availability.diagnostics);

        if (!options.requireApproval) return commit(c, null);

        const request: DiagramConnectionRequest = freeze({ id: deps.nextId('connection'), revision: store.revision, command: structuredClone(c) as DiagramConnectionCommand }) as DiagramConnectionRequest;

        gesture = null;
        set({ status: 'pending-approval', request, preview: null, diagnostics: [], result: null }, request.command);

        try {
            options.onApprovalRequest?.(request);
        } catch {
            // A failing approval callback leaves the request pending for `resolve`; it cannot commit by itself.
        }

        return state;
    };

    const invalidatePending = (reason: string) => {
        if (state.status === 'pending-approval') settled('stale', [diag('stale-revision', '', reason)], null, state.request);
    };

    const stopCommits = store.subscribeCommits((commit_) => {
        if (state.status === 'pending-approval' && state.request && commit_.revision > state.request.revision) invalidatePending('The model changed while the request was pending.');
        else if (gesture && commit_.revision !== gesture.revision) {
            // A foreign commit under a running gesture makes its starting geometry obsolete.
            settled('stale', [diag('stale-revision', '', 'The model changed during the gesture.')]);
        }
    });
    const stopPolicy = deps.subscribePolicyChanges?.(() => {
        if (state.status === 'pending-approval') invalidatePending('The editing policy changed while the request was pending.');
        else if (gesture) settled('cancelled', [diag('invalid-command', '', 'The editing policy changed.')]);
    });

    // Handles

    const recordOf = (id: string) => model().connectors.find((c) => c.id === id);

    const handlesOf = (connectorId: string): DiagramConnectionHandle[] => {
        const rec = recordOf(connectorId);
        const sc = scene().connectors.get(connectorId);

        if (!rec || !sc || sc.hidden) return [];

        const out: DiagramConnectionHandle[] = [];
        const make = (kind: DiagramConnectionHandle['kind'], index: number, label: string, point: DiagramPoint, extra: Partial<DiagramConnectionHandle> = {}) =>
            out.push({ id: connectionHandleId(connectorId, kind, index), label, point, kind, index, ...extra });

        make('source', 0, 'Source endpoint', sc.source);
        make('target', 0, 'Target endpoint', sc.target);

        if (rec.type === 'polyline') {
            sc.authoredWaypoints.forEach((p, i) => make('waypoint', i, `Bend ${i + 1}`, p));

            const chain = [sc.source, ...sc.authoredWaypoints, sc.target];

            for (let i = 0; i < chain.length - 1; i++) {
                const a = chain[i];
                const b = chain[i + 1];
                const len = distance(a, b);

                make('insertion', i, `Insert bend ${i + 1}`, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, { compact: len < COMPACT_LEG });
            }
        } else if (rec.type === 'orthogonal') {
            const pts = routePoints(sc);

            // Only interior legs move: the first and last are tied to their endpoints.
            for (let i = 1; i + 2 < pts.length; i++) {
                const a = pts[i];
                const b = pts[i + 1];
                const horizontal = Math.abs(a.y - b.y) < 1e-6;
                const vertical = Math.abs(a.x - b.x) < 1e-6;

                if (!horizontal && !vertical) continue;

                make('segment', i, `Segment ${i}`, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, { axis: horizontal ? 'y' : 'x', compact: distance(a, b) < COMPACT_LEG });
            }
        } else if (rec.type === 'bezier') {
            const controls = worldControls(rec, sc);

            if (controls) {
                make('control1', 0, 'Bezier control 1', controls.control1);
                make('control2', 0, 'Bezier control 2', controls.control2);
            }
        }

        return out;
    };

    /** The route as a deduplicated point chain (source, bends, target). */
    const routePoints = (sc: DiagramSceneConnector): DiagramPoint[] => {
        const pts = flattenDiagramPath(sc.routingPath ?? sc.path);
        const out: DiagramPoint[] = [];

        for (const p of pts) if (!out.length || distance(out[out.length - 1], p) > 1e-6) out.push(p);

        return out;
    };

    const worldControls = (rec: DiagramReadonly<DiagramConnectorRecord>, sc: DiagramSceneConnector): { control1: DiagramPoint; control2: DiagramPoint } | null => {
        if (rec.controls) return { control1: toWorld(rec.controls.control1, rec.parentId), control2: toWorld(rec.controls.control2, rec.parentId) };

        const segs = sc.path.segments;

        if (segs.length === 1 && segs[0].kind === 'cubic') return { control1: { ...segs[0].control1 }, control2: { ...segs[0].control2 } };

        return null;
    };

    /** Drops waypoints that sit on a straight axis-aligned run between their neighbors, only around the points an edit touched. */
    const tidy = (points: DiagramPoint[], source: DiagramPoint, target: DiagramPoint, touched: ReadonlySet<number>): DiagramPoint[] => {
        const chain = [source, ...points, target];
        const keep = chain.map(() => true);

        for (let i = 1; i < chain.length - 1; i++) {
            if (!touched.has(i - 1)) continue;

            const a = chain[i - 1];
            const p = chain[i];
            const b = chain[i + 1];

            if ((Math.abs(a.x - p.x) < 1e-6 && Math.abs(p.x - b.x) < 1e-6) || (Math.abs(a.y - p.y) < 1e-6 && Math.abs(p.y - b.y) < 1e-6)) keep[i] = false;
        }

        return points.filter((_, i) => keep[i + 1]);
    };

    const handleCommandOf = (handleId: string, world: DiagramPoint): DiagramConnectionCommand | null => {
        const parsed = parseHandle(handleId);

        if (!parsed || !isFinitePoint(world)) return null;

        const rec = recordOf(parsed.connectorId);
        const sc = scene().connectors.get(parsed.connectorId);

        if (!rec || !sc) return null;

        const local = toLocal(world, rec.parentId);
        const id = rec.id;

        switch (parsed.kind) {
            case 'source':
            case 'target':
                return { kind: 'reconnect', id, end: parsed.kind, endpoint: { kind: 'point', point: local } };
            case 'waypoint': {
                const wps = rec.waypoints.map((p) => ({ ...p }));

                if (parsed.index >= wps.length) return null;

                wps[parsed.index] = local;

                return { kind: 'path', id, waypoints: wps };
            }
            case 'insertion': {
                const wps = rec.waypoints.map((p) => ({ ...p }));

                if (parsed.index > wps.length) return null;

                wps.splice(parsed.index, 0, local);

                return { kind: 'path', id, waypoints: wps, ...(rec.type === 'polyline' ? {} : { type: 'polyline' as const }) };
            }
            case 'segment': {
                const pts = routePoints(sc);
                const i = parsed.index;

                if (i < 1 || i + 2 >= pts.length) return null;

                const a = pts[i];
                const b = pts[i + 1];
                const horizontal = Math.abs(a.y - b.y) < 1e-6;
                const vertical = Math.abs(a.x - b.x) < 1e-6;

                if (!horizontal && !vertical) return null;

                // A leg only moves perpendicular to itself; the other component of the pointer is ignored.
                const shift = horizontal ? { x: 0, y: world.y - a.y } : { x: world.x - a.x, y: 0 };

                if (shift.x === 0 && shift.y === 0) return null;

                const moved = pts.map((p, k) => (k === i || k === i + 1 ? { x: p.x + shift.x, y: p.y + shift.y } : { ...p }));
                const inner = moved.slice(1, -1);
                const tidied = tidy(inner, moved[0], moved[moved.length - 1], new Set([i - 2, i - 1, i, i + 1]));

                return { kind: 'path', id, waypoints: tidied.map((p) => toLocal(p, rec.parentId)) };
            }
            case 'control1':
            case 'control2': {
                const current = worldControls(rec, sc);

                if (!current) return null;

                const next = { control1: toLocal(parsed.kind === 'control1' ? world : current.control1, rec.parentId), control2: toLocal(parsed.kind === 'control2' ? world : current.control2, rec.parentId) };

                return { kind: 'path', id, controls: next, waypoints: [], ...(rec.type === 'bezier' ? {} : { type: 'bezier' as const }) };
            }
        }
    };

    const previewForPath = (c: Extract<DiagramConnectionCommand, { kind: 'path' }>): DiagramSceneConnector | null => {
        const rec = recordOf(c.id);
        const sc = scene().connectors.get(c.id);

        if (!rec || !sc) return null;

        const kind = (c.type ?? rec.type) as DiagramConnectionPathType;
        const waypoints = (c.waypoints ?? rec.waypoints).map((p) => toWorld(p, rec.parentId));
        const controls =
            c.controls === null
                ? undefined
                : c.controls
                  ? { control1: toWorld(c.controls.control1, rec.parentId), control2: toWorld(c.controls.control2, rec.parentId) }
                  : rec.controls
                    ? { control1: toWorld(rec.controls.control1, rec.parentId), control2: toWorld(rec.controls.control2, rec.parentId) }
                    : undefined;
        const path = createDiagramPath(sc.source, sc.target, { kind, waypoints: kind === 'bezier' ? [] : waypoints, controls: kind === 'bezier' && !waypoints.length ? controls : undefined });
        const pts = flattenDiagramPath(path);

        return { ...sc, path, routingPath: undefined, authoredWaypoints: waypoints, worldBounds: (boundsFromPoints(pts) ?? sc.worldBounds) as DiagramBounds };
    };

    // Public surface

    const editor: DiagramConnectionEditor = {
        getSnapshot: () => state,
        get command() {
            return command;
        },
        get active() {
            return gesture !== null || state.status === 'pending-approval';
        },
        subscribe: (listener) => emitter.subscribe(listener),

        configure(next, type) {
            options = next ?? {};

            if (type !== undefined) connectionType = type;

            if (gesture || state.status === 'pending-approval') editor.cancel();
        },

        pick(world, pick: DiagramConnectionPickOptions = {}) {
            const s = scene();
            const radius = pick.radius ?? 0;

            if (radius > 0) {
                let best: { nodeId: string; portId: string; d: number } | null = null;

                for (const n of s.nodes.values()) {
                    if (n.hidden || n.frame || (pick.exposedNodeIds && !pick.exposedNodeIds.has(n.id))) continue;

                    for (const p of n.ports) {
                        const d = distance(p.position, world);

                        if (d <= radius && (!best || d < best.d)) best = { nodeId: n.id, portId: p.id, d };
                    }
                }

                if (best) return { kind: 'node', nodeId: best.nodeId, portId: best.portId };
            }

            const hit = s.pick(world, pick.tolerance ?? 0);

            if (hit?.kind === 'node') {
                const n = s.nodes.get(hit.id);

                if (n && !n.frame) return { kind: 'node', nodeId: hit.id };
            }

            return { kind: 'point', point: { x: world.x, y: world.y } };
        },

        create(source, target, options = {}) {
            const partial: Partial<DiagramConnectorRecord> = typeof options === 'string' ? { type: options } : options;
            const m = model();
            const used = new Set<string>([
                ...m.pages.map((p) => p.id),
                ...m.layers.map((l) => l.id),
                ...m.nodes.flatMap((n) => [n.id, ...n.ports.map((p) => p.id), ...n.labels.map((l) => l.id)]),
                ...m.connectors.flatMap((c) => [c.id, ...c.labels.map((l) => l.id)])
            ]);
            const page = deps.getPageId();
            const layerOfEnd = (e: DiagramEndpoint) => (e.kind === 'node' ? m.nodes.find((n) => n.id === e.nodeId)?.layerId : undefined);
            const usable = (id: string | undefined) => (id && m.layers.some((l) => l.id === id && l.pageId === page && !l.locked && l.visible !== false) ? id : undefined);
            const layerId =
                partial.layerId ??
                usable(deps.getActiveLayerId?.()) ??
                usable(layerOfEnd(source)) ??
                usable(layerOfEnd(target)) ??
                m.layers.find((l) => l.pageId === page && !l.locked && l.visible !== false)?.id ??
                m.layers.find((l) => l.pageId === page)?.id ??
                '';

            return { id: createDiagramId('connector', used), pageId: page, layerId, type: connectionType, source, target, waypoints: [], labels: [], ...partial };
        },

        availability: (c) => evaluate(c).availability,
        commandAvailability: (c) => evaluate(c).availability,

        begin(source, pointer) {
            if (gesture || state.status === 'pending-approval') editor.cancel();

            // The layer of the connector is only known at creation, so the start checks the endpoint node and the store.
            const node = source.kind === 'node' ? [source.nodeId] : [];
            const startCheck = combineAvailability(policy.base(), node.length ? policy.records(node, 'connect') : AVAILABLE);
            const diagnostics: DiagramStoreDiagnostic[] = [];

            if (!startCheck.available) diagnostics.push(...startCheck.diagnostics);
            else if (source.kind === 'point' && !options.allowDangling) diagnostics.push(diag('invalid-command', '/source', 'Free endpoints are not allowed: start from a node or a port.'));
            else if (source.kind === 'node') {
                const n = model().nodes.find((x) => x.id === source.nodeId);
                const port = n && source.portId !== undefined ? n.ports.find((p) => p.id === source.portId) : undefined;

                if (!n) diagnostics.push(diag('invalid-reference', '/source', 'The node does not exist.'));
                else if (n.frame) diagnostics.push(diag('invalid-command', '/source', 'A visual frame cannot be connected.'));
                else if (source.portId !== undefined && !port) diagnostics.push(diag('invalid-reference', '/source/portId', 'The port does not exist on that node.'));
                else if (port && (port.direction === 'in' || port.direction === 'input')) diagnostics.push(diag('invalid-command', '/source/portId', 'An input port cannot start a connection.'));
            }

            if (diagnostics.length) return settled('rejected', diagnostics);

            gesture = { kind: 'create', source, target: null, pointer: pointer ?? null, revision: store.revision };

            return set({ status: 'preview', request: null, preview: pointer ? previewCreate(gesture) : null, diagnostics: [], result: null }, null);
        },

        beginReconnect(connectorId, end, pointer) {
            if (gesture || state.status === 'pending-approval') editor.cancel();

            const rec = recordOf(connectorId);

            if (!rec) return settled('rejected', [diag('invalid-reference', '/id', 'The connector does not exist.')]);

            const allowed = combineAvailability(policy.base(), policy.records([connectorId], 'reconnect'));

            if (!allowed.available) return settled('rejected', allowed.diagnostics);

            gesture = { kind: 'reconnect', id: connectorId, end, fixed: (end === 'source' ? rec.target : rec.source) as DiagramEndpoint, target: null, pointer: pointer ?? null, revision: store.revision };

            return set({ status: 'preview', request: null, preview: previewCreate(gesture), diagnostics: [], result: null }, null);
        },

        update(target, pointer) {
            if (!gesture || gesture.kind === 'handle') return state;

            gesture = { ...gesture, target, pointer: pointer ?? gesture.pointer };

            const check = candidateCheck(gesture, target);

            return set({ status: 'preview', request: null, preview: previewCreate(gesture), diagnostics: check, result: null }, null);
        },

        execute: (c) => submit(c),

        finish(target, pointer) {
            if (!gesture || gesture.kind === 'handle') return state;

            const g = gesture;
            const chosen = target ?? g.target;

            if (!chosen) return settled('cancelled', [diag('invalid-command', '/target', 'No endpoint was chosen.')]);

            // A free endpoint stores the pointer in the connector's own space (page space for a new connector).
            const resolved: DiagramEndpoint = chosen.kind === 'point' ? { kind: 'point', point: toLocal(pointer ?? g.pointer ?? chosen.point, g.kind === 'reconnect' ? recordOf(g.id)?.parentId : undefined) } : chosen;

            if (g.kind === 'create') {
                const connector = editor.create(g.source, resolved);

                return submit({ kind: 'create', connector });
            }

            return submit({ kind: 'reconnect', id: g.id, end: g.end, endpoint: resolved });
        },

        resolve(requestId, accepted) {
            const pending = state.request;

            if (state.status !== 'pending-approval' || !pending || pending.id !== requestId) return settled('stale', [diag('stale-revision', '/requestId', 'The request is not the pending one.')]);

            if (store.revision !== pending.revision) return settled('stale', [diag('stale-revision', '', 'The model changed while the request was pending.')], null, pending);

            if (!accepted) return settled('rejected', [diag('invalid-command', '', 'The request was rejected.')], null, pending);

            const cmd = pending.command as DiagramConnectionCommand;
            // Acceptance checks the candidate again against current geometry and policy.
            const { availability } = evaluate(cmd);

            if (!availability.available) return settled('rejected', availability.diagnostics, null, pending);

            set({ status: 'accepted', request: pending, preview: null, diagnostics: [], result: null }, pending.command);

            return commit(cmd, pending);
        },

        cancel() {
            if (!gesture && state.status !== 'pending-approval' && state.status !== 'preview') return state;

            return settled('cancelled');
        },

        handles: handlesOf,
        handleCommand: handleCommandOf,

        beginHandleEdit(handleId) {
            if (gesture || state.status === 'pending-approval') editor.cancel();

            const parsed = parseHandle(handleId);
            const rec = parsed ? recordOf(parsed.connectorId) : undefined;

            if (!parsed || !rec) return settled('rejected', [diag('invalid-reference', '/handleId', 'The handle does not exist.')]);

            const allowed = combineAvailability(policy.base(), policy.records([rec.id], parsed.kind === 'source' || parsed.kind === 'target' ? 'reconnect' : 'path'));

            if (!allowed.available) return settled('rejected', allowed.diagnostics);

            gesture = { kind: 'handle', handleId, parsed, last: null, revision: store.revision };

            return set({ status: 'preview', request: null, preview: scene().connectors.get(rec.id) ?? null, diagnostics: [], result: null }, null);
        },

        updateHandleEdit(point) {
            if (!gesture || gesture.kind !== 'handle') return state;

            const cmd = handleCommandOf(gesture.handleId, point);

            // A move that produces nothing keeps the last valid preview.
            if (!cmd || cmd.kind !== 'path') return state;

            const next = previewForPath(cmd);
            const check = evaluate(cmd);

            if (!check.availability.available) return set({ ...state, diagnostics: check.availability.diagnostics }, null);

            gesture = { ...gesture, last: cmd };

            return set({ status: 'preview', request: null, preview: next, diagnostics: [], result: null }, cmd);
        },

        finishHandleEdit() {
            if (!gesture || gesture.kind !== 'handle') return state;

            const last = gesture.last;

            gesture = null;

            if (!last) return settled('cancelled');

            return submit(last);
        },

        executeHandle(handleId, point) {
            const cmd = handleCommandOf(handleId, point);

            if (!cmd) return settled('rejected', [diag('invalid-command', '/handleId', 'The handle cannot move there.')]);

            return submit(cmd);
        },

        removeHandleCommand(handleId) {
            const parsed = parseHandle(handleId);
            const rec = parsed ? recordOf(parsed.connectorId) : undefined;

            if (!parsed || !rec || parsed.kind !== 'waypoint' || parsed.index >= rec.waypoints.length) return null;

            return { kind: 'path', id: rec.id, waypoints: rec.waypoints.filter((_, i) => i !== parsed.index).map((p) => ({ ...p })) };
        },

        removeHandle(handleId) {
            const cmd = editor.removeHandleCommand(handleId);

            return cmd ? submit(cmd) : settled('rejected', [diag('invalid-command', '/handleId', 'Only a bend can be removed.')]);
        },

        historyAvailability(direction) {
            if (policy.readOnly) return denied(diag('invalid-command', '', 'The diagram is read-only.'));

            return policy.patches(store.inspectHistory(direction));
        },

        dispose() {
            if (disposed) return;

            gesture = null;
            disposed = true;
            stopCommits();
            stopPolicy?.();
            emitter.clear();
        }
    };

    const candidateCheck = (g: Extract<Gesture, { kind: 'create' | 'reconnect' }>, target: DiagramEndpoint): DiagramStoreDiagnostic[] => {
        const source = g.kind === 'create' ? g.source : g.end === 'source' ? target : g.fixed;
        const dest = g.kind === 'create' ? target : g.end === 'target' ? target : g.fixed;

        return checkConnection(model(), options, source, dest, { excludeConnectorId: g.kind === 'reconnect' ? g.id : undefined, pageId: deps.getPageId() });
    };

    return editor;
}
