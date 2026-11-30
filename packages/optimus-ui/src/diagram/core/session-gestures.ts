/**
 * Pointer gestures of a session: press, move with snapping, resize and rotate by handle, marquee, pan, connect, reconnect and connector
 * handle edits. A gesture previews through the editors and ends in exactly one transaction (or none, when cancelled). Inputs are
 * viewport-local CSS pixels; the host only forwards pointer down, move, up and cancel.
 *
 * @module diagram/core/session-gestures
 */
import type {
    DiagramAidOptions,
    DiagramBounds,
    DiagramConnectionEditor,
    DiagramDrawingEditor,
    DiagramDrawingSpec,
    DiagramEditCommand,
    DiagramEditHandle,
    DiagramEndpoint,
    DiagramGuide,
    DiagramPoint,
    DiagramPointerInput,
    DiagramResizeAnchor,
    DiagramSceneCache,
    DiagramSceneNode,
    DiagramSelectionMode,
    DiagramSessionTool,
    DiagramSnapTarget,
    DiagramStore,
    DiagramViewportState
} from '@openng/optimus-ui/types/diagram';
import type { DiagramEditorInternal } from './editor';
import { ANCHOR_FRACTIONS, OPPOSITE_ANCHOR } from './editor-plan';
import { applyMatrix, boundsCenter, distance, invertMatrix, normalizeBounds, unionAllBounds } from './geometry';
import { snapDiagramBounds, snapDiagramPoint } from './snap';
import { reasonOf } from './session-support';

export interface GestureHost {
    store: DiagramStore;
    scene(): DiagramSceneCache;
    editor: DiagramEditorInternal;
    connections: DiagramConnectionEditor;
    /** The drawing editor and what the Draw tool currently creates. */
    drawing?: { editor: DiagramDrawingEditor; spec(): DiagramDrawingSpec | null };
    view(): DiagramViewportState;
    screenToWorld(point: DiagramPoint): DiagramPoint;
    tool(): DiagramSessionTool;
    aids(): Required<DiagramAidOptions>;
    portHitRadius(): number;
    dragThreshold(): number;
    selectedIds(): readonly string[];
    focusedId(): string | null;
    select(ids: readonly string[], mode?: DiagramSelectionMode): void;
    setMarquee(bounds: DiagramBounds | null): void;
    setGuides(guides: readonly DiagramGuide[]): void;
    setInteracting(value: boolean): void;
    panBy(dx: number, dy: number): void;
    setNavigationTarget(target: { pageId: string; nodeId?: string } | null): void;
    /** Called after any change of gesture state that a snapshot shows. */
    changed(): void;
}

type Gesture =
    | { kind: 'press'; id: number; startScreen: DiagramPoint; startWorld: DiagramPoint; hit: { kind: 'node' | 'connector'; id: string } | null; additive: boolean; type: DiagramPointerInput['type'] }
    | { kind: 'move'; id: number; startWorld: DiagramPoint; bounds: DiagramBounds; ports: DiagramPoint[]; excluded: Set<string> }
    | { kind: 'resize'; id: number; handle: DiagramResizeAnchor; fixed: DiagramResizeAnchor; frame: ResizeFrame }
    | { kind: 'rotate'; id: number; pivot: DiagramPoint; startAngle: number; single: boolean }
    | { kind: 'marquee'; id: number; startWorld: DiagramPoint; base: readonly string[]; additive: boolean; moved: boolean }
    | { kind: 'pan'; id: number; last: DiagramPoint; moved: boolean; clearOnClick: boolean; startScreen: DiagramPoint }
    | { kind: 'connect'; id: number; moved: boolean; startScreen: DiagramPoint; sticky: boolean }
    | { kind: 'handle'; id: number; moved: boolean }
    | { kind: 'draw'; id: number; moved: boolean; startScreen: DiagramPoint }
    | { kind: 'idle'; id: number };

type ResizeFrame = { single: DiagramSceneNode } | { union: DiagramBounds };

const HANDLE_RADIUS = 9;
const ROTATE_OFFSET = 20;
const PICK_TOLERANCE = 3;

const AXIS_X: ReadonlySet<DiagramResizeAnchor> = new Set(['e', 'w', 'ne', 'nw', 'se', 'sw']);
const AXIS_Y: ReadonlySet<DiagramResizeAnchor> = new Set(['n', 's', 'ne', 'nw', 'se', 'sw']);

const ANCHOR_LABEL: Readonly<Record<DiagramResizeAnchor, string>> = { nw: 'top left', n: 'top', ne: 'top right', e: 'right', se: 'bottom right', s: 'bottom', sw: 'bottom left', w: 'left', center: 'center' };

/** The transform handles of the current selection, in world coordinates. Empty without an editable node root. */
export function computeEditHandles(editor: DiagramEditorInternal, zoom: number): DiagramEditHandle[] {
    const roots = editor.selectionGeometry();

    if (!roots.length) return [];

    const point = (anchor: DiagramResizeAnchor): DiagramPoint => {
        const f = ANCHOR_FRACTIONS[anchor];

        if (roots.length === 1) {
            const n = roots[0];

            return applyMatrix(n.transform, { x: f.x * n.localBounds.width, y: f.y * n.localBounds.height });
        }

        const u = unionAllBounds(roots.map((r) => r.worldBounds))!;

        return { x: u.x + f.x * u.width, y: u.y + f.y * u.height };
    };
    const handles: DiagramEditHandle[] = [];
    const ids = roots.map((r) => r.id);

    for (const anchor of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as DiagramResizeAnchor[]) {
        // Keyboard activation grows the selection by 10% around the opposite side.
        const command: DiagramEditCommand = { kind: 'resize', scaleX: AXIS_X.has(anchor) ? 1.1 : 1, scaleY: AXIS_Y.has(anchor) ? 1.1 : 1, anchor: OPPOSITE_ANCHOR[anchor] };
        const a = editor.availability(command, ids);

        handles.push({ id: `resize-${anchor}`, point: point(anchor), label: `Resize ${ANCHOR_LABEL[anchor]}`, command, available: a.available, reason: reasonOf(a) });
    }

    const rotate: DiagramEditCommand = { kind: 'rotate', degrees: 15 };
    const rotation = editor.availability(rotate, ids);
    const center = roots.length === 1 ? applyMatrix(roots[0].transform, roots[0].rotationOrigin) : boundsCenter(unionAllBounds(roots.map((r) => r.worldBounds))!);

    for (const corner of ['nw', 'ne', 'se', 'sw'] as DiagramResizeAnchor[]) {
        const p = point(corner);
        const d = distance(p, center) || 1;
        // The affordance sits a fixed number of CSS pixels outward along the line from the selection center.
        const out = { x: p.x + ((p.x - center.x) / d) * (ROTATE_OFFSET / zoom), y: p.y + ((p.y - center.y) / d) * (ROTATE_OFFSET / zoom) };

        handles.push({ id: `rotate-${corner}`, point: out, label: `Rotate ${ANCHOR_LABEL[corner]}`, command: rotate, available: rotation.available, reason: reasonOf(rotation) });
    }

    return handles;
}

export interface GestureController {
    readonly kind: Gesture['kind'] | null;
    readonly rotating: boolean;
    begin(input: DiagramPointerInput): boolean;
    move(input: DiagramPointerInput): void;
    end(input: DiagramPointerInput): void;
    cancel(id?: number): void;
    beginHandle(handleId: string, input: DiagramPointerInput): boolean;
    beginConnection(input: DiagramPointerInput, acquired?: DiagramEndpoint | null): boolean;
    moveConnection(input: DiagramPointerInput, acquired?: DiagramEndpoint | null): void;
    hoverConnection(input: DiagramPointerInput, acquired?: DiagramEndpoint | null): void;
    endConnection(input: DiagramPointerInput, acquired?: DiagramEndpoint | null): void;
    activateConnection(endpoint: DiagramEndpoint): void;
    /** A click-started connection is waiting for its second click. */
    readonly sticky: boolean;
}

export function createGestureController(host: GestureHost): GestureController {
    let gesture: Gesture | null = null;
    // A click-started connection has no pointer down: it lives between clicks.
    let stickyConnection = false;

    const worldOf = (input: DiagramPointerInput) => host.screenToWorld(input.point);
    const zoom = () => host.view().zoom;

    const finishGesture = () => {
        gesture = null;
        host.setInteracting(false);
        host.setGuides([]);
        host.setMarquee(null);
        host.changed();
    };

    const startInteraction = (g: Gesture) => {
        gesture = g;
        host.setInteracting(true);
        host.changed();
    };

    const acquire = (input: DiagramPointerInput, acquired?: DiagramEndpoint | null, exposed?: ReadonlySet<string>): DiagramEndpoint => {
        if (acquired) return acquired;

        const z = zoom();

        return host.connections.pick(worldOf(input), { radius: acquired === null ? 0 : host.portHitRadius() / z, tolerance: PICK_TOLERANCE / z, exposedNodeIds: exposed });
    };

    // Snapping

    const snapTargets = (bounds: DiagramBounds, tol: number, max: number, excluded: Set<string>): DiagramSnapTarget[] => {
        const scene = host.scene();
        const world = scene.worldBounds ?? bounds;
        const strips: DiagramBounds[] = [
            { x: bounds.x - tol, y: world.y - 1, width: bounds.width + tol * 2, height: world.height + 2 },
            { x: world.x - 1, y: bounds.y - tol, width: world.width + 2, height: bounds.height + tol * 2 }
        ];
        const seen = new Map<string, DiagramSceneNode>();

        for (const strip of strips) for (const n of scene.querySnapNodes(strip, max, excluded)) seen.set(n.id, n);

        return [...seen.values()].map((n) => ({ id: n.id, bounds: n.worldBounds, ports: n.ports.map((p) => p.position) }));
    };

    const snapBody = (bounds: DiagramBounds, ports: readonly DiagramPoint[], excluded: Set<string>, off: boolean) => {
        const aids = host.aids();

        if (!aids.snap || off) return { delta: { x: 0, y: 0 }, guides: [] as readonly DiagramGuide[] };

        const z = zoom();
        const result = snapDiagramBounds(bounds, snapTargets(bounds, aids.tolerance / z, aids.maxCandidates, excluded), aids, z, ports);

        return { delta: result.delta, guides: result.guides };
    };

    // Move

    const startMove = (g: Extract<Gesture, { kind: 'press' }>): boolean => {
        const ids = host.selectedIds();
        const check = host.editor.availability({ kind: 'move', delta: { x: 0, y: 0 } }, ids);

        if (!check.available) return false;

        const roots = host.editor.selectionGeometry(ids);
        const frame = unionAllBounds(roots.map((r) => r.worldBounds));

        if (!frame) return false;

        const begun = host.editor.begin({ kind: 'move', delta: { x: 0, y: 0 } }, ids);

        if (begun.status !== 'pending') return false;

        const scene = host.scene();
        const excluded = new Set<string>();

        for (const r of roots) {
            excluded.add(r.id);

            for (const d of scene.descendantIds(r.id)) excluded.add(d);
        }

        startInteraction({ kind: 'move', id: g.id, startWorld: g.startWorld, bounds: frame, ports: roots.flatMap((r) => r.ports.map((p) => ({ ...p.position }))), excluded });

        return true;
    };

    const updateMove = (g: Extract<Gesture, { kind: 'move' }>, input: DiagramPointerInput) => {
        const w = worldOf(input);
        const raw = { x: w.x - g.startWorld.x, y: w.y - g.startWorld.y };
        const moving = { ...g.bounds, x: g.bounds.x + raw.x, y: g.bounds.y + raw.y };
        const snap = snapBody(
            moving,
            g.ports.map((p) => ({ x: p.x + raw.x, y: p.y + raw.y })),
            g.excluded,
            input.alt === true
        );

        host.setGuides(snap.guides);
        host.editor.update({ kind: 'move', delta: { x: raw.x + snap.delta.x, y: raw.y + snap.delta.y } });
        host.changed();
    };

    // Resize and rotate

    const startHandleGesture = (handleId: string, input: DiagramPointerInput): boolean => {
        const handle = computeEditHandles(host.editor, zoom()).find((h) => h.id === handleId);

        if (!handle || !handle.available) return false;

        const roots = host.editor.selectionGeometry();
        const world = worldOf(input);

        if (handleId.startsWith('resize-')) {
            const anchor = handleId.slice(7) as DiagramResizeAnchor;
            // A bare press previews the unscaled frame, so it changes nothing until the pointer moves.
            const begun = host.editor.begin(
                { kind: 'resize', scaleX: 1, scaleY: 1, anchor: OPPOSITE_ANCHOR[anchor] },
                roots.map((r) => r.id)
            );

            if (begun.status !== 'pending') return false;

            const frame: ResizeFrame = roots.length === 1 ? { single: roots[0] } : { union: unionAllBounds(roots.map((r) => r.worldBounds))! };

            startInteraction({ kind: 'resize', id: input.id, handle: anchor, fixed: OPPOSITE_ANCHOR[anchor], frame });

            return true;
        }

        const single = roots.length === 1;
        const pivot = single ? applyMatrix(roots[0].transform, roots[0].rotationOrigin) : boundsCenter(unionAllBounds(roots.map((r) => r.worldBounds))!);
        const begun = host.editor.begin(
            { kind: 'rotate', degrees: 0 },
            roots.map((r) => r.id)
        );

        if (begun.status !== 'pending') return false;

        startInteraction({ kind: 'rotate', id: input.id, pivot, startAngle: Math.atan2(world.y - pivot.y, world.x - pivot.x), single });

        return true;
    };

    const updateResize = (g: Extract<Gesture, { kind: 'resize' }>, input: DiagramPointerInput) => {
        let w = worldOf(input);
        const f = ANCHOR_FRACTIONS[g.fixed];
        const h = ANCHOR_FRACTIONS[g.handle];
        const aids = host.aids();

        // A single node's dragged corner snaps; several nodes do not get individual corner snaps.
        if ('single' in g.frame && aids.snap && input.alt !== true) {
            const z = zoom();
            const result = snapDiagramPoint(w, snapTargets({ x: w.x, y: w.y, width: 0, height: 0 }, aids.tolerance / z, aids.maxCandidates, new Set([g.frame.single.id])), aids, z);

            w = { x: w.x + result.delta.x, y: w.y + result.delta.y };
            host.setGuides(result.guides);
        }

        let sx = 1;
        let sy = 1;

        if ('single' in g.frame) {
            const node = g.frame.single;
            const inv = invertMatrix(node.transform);

            if (!inv) return;

            const local = applyMatrix(inv, w);
            const width = node.localBounds.width;
            const height = node.localBounds.height;

            if (AXIS_X.has(g.handle) && h.x !== f.x) sx = (local.x - f.x * width) / ((h.x - f.x) * width);

            if (AXIS_Y.has(g.handle) && h.y !== f.y) sy = (local.y - f.y * height) / ((h.y - f.y) * height);
        } else {
            const u = g.frame.union;
            const fixed = { x: u.x + f.x * u.width, y: u.y + f.y * u.height };

            if (AXIS_X.has(g.handle) && h.x !== f.x) sx = (w.x - fixed.x) / ((h.x - f.x) * u.width);

            if (AXIS_Y.has(g.handle) && h.y !== f.y) sy = (w.y - fixed.y) / ((h.y - f.y) * u.height);
        }

        host.editor.update({ kind: 'resize', scaleX: sx, scaleY: sy, anchor: g.fixed, preserveAspect: input.shift === true });
        host.changed();
    };

    const updateRotate = (g: Extract<Gesture, { kind: 'rotate' }>, input: DiagramPointerInput) => {
        const w = worldOf(input);
        let degrees = ((Math.atan2(w.y - g.pivot.y, w.x - g.pivot.x) - g.startAngle) * 180) / Math.PI;

        // Keep the relative angle within one turn so that crossing the seam does not jump by 360 degrees.
        while (degrees > 180) degrees -= 360;

        while (degrees <= -180) degrees += 360;

        if (input.shift) degrees = Math.round(degrees / 15) * 15;

        host.editor.update(g.single ? { kind: 'rotate', degrees } : { kind: 'rotate', degrees, center: g.pivot });
        host.changed();
    };

    // Marquee

    const updateMarquee = (g: Extract<Gesture, { kind: 'marquee' }>, input: DiagramPointerInput) => {
        const rect = normalizeBounds(g.startWorld, worldOf(input));
        const found = host.scene().query(rect);
        // A lane record is selected through its pool.
        const ids = [...new Set([...found.nodes.map((n) => host.store.getRecord('nodes', n.id)?.laneOf ?? n.id), ...found.connectors.map((c) => c.id)])];

        g.moved = true;
        host.setMarquee(rect);
        host.select(g.additive ? [...g.base, ...ids] : ids, 'replace');
    };

    // Connection

    const startConnection = (input: DiagramPointerInput, endpoint: DiagramEndpoint, sticky: boolean): boolean => {
        const state = host.connections.begin(endpoint, worldOf(input));

        if (state.status !== 'preview') return false;

        startInteraction({ kind: 'connect', id: input.id, moved: false, startScreen: input.point, sticky });

        return true;
    };

    const exposedNodes = (pointNode?: string): Set<string> => {
        const s = new Set<string>(host.selectedIds());
        const f = host.focusedId();

        if (f) s.add(f);

        if (pointNode) s.add(pointNode);

        return s;
    };

    const tryHandle = (input: DiagramPointerInput): boolean => {
        const selected = host.selectedIds();

        if (selected.length !== 1 || !host.store.getRecord('connectors', selected[0])) return false;

        const world = worldOf(input);
        const radius = HANDLE_RADIUS / zoom();
        let best: { id: string; kind: string; d: number } | null = null;

        for (const h of host.connections.handles(selected[0])) {
            const d = distance(h.point, world);

            // An endpoint wins ties against the bends next to it.
            if (d <= radius && (!best || d < best.d - 1e-9)) best = { id: h.id, kind: h.kind, d };
        }

        if (!best) return false;

        const connectorId = selected[0];

        if (best.kind === 'source' || best.kind === 'target') {
            const state = host.connections.beginReconnect(connectorId, best.kind, world);

            if (state.status !== 'preview') return false;

            startInteraction({ kind: 'connect', id: input.id, moved: false, startScreen: input.point, sticky: false });

            return true;
        }

        let handleId = best.id;

        if (best.kind === 'insertion') {
            // A plus becomes the bend it inserts, so the drag continues on the new point.
            const command = host.connections.handleCommand(best.id, world);

            if (!command || command.kind !== 'path') return false;

            const result = host.connections.execute(command);

            if (result.status !== 'committed') return false;

            const index = Number(/:(\d+)$/.exec(best.id)![1]);

            handleId = `${connectorId}:waypoint:${index}`;
        }

        const state = host.connections.beginHandleEdit(handleId);

        if (state.status !== 'preview') return false;

        startInteraction({ kind: 'handle', id: input.id, moved: false });

        return true;
    };

    const controller: GestureController = {
        get kind() {
            return gesture?.kind ?? null;
        },
        get rotating() {
            return gesture?.kind === 'rotate';
        },
        get sticky() {
            return stickyConnection;
        },

        begin(input) {
            if (input.button !== undefined && input.button !== 0 && input.button !== 1) return false;

            if (gesture && gesture.id !== input.id) return false;

            if (gesture) controller.cancel();

            const world = worldOf(input);
            const tool = host.tool();

            // The second click of a click-started connection finishes it.
            if (stickyConnection) {
                const endpoint = acquire(input);

                stickyConnection = false;
                host.connections.finish(endpoint, world);
                host.changed();

                return true;
            }

            if (input.pan || tool === 'pan' || input.button === 1) {
                startInteraction({ kind: 'pan', id: input.id, last: input.point, moved: false, clearOnClick: false, startScreen: input.point });

                return true;
            }

            if (tool === 'draw') {
                const spec = host.drawing?.spec();

                if (!spec || !host.drawing || !input.point) return false;

                const started = host.drawing.editor.begin(spec, world);

                // A refused start keeps its reason in the drawing state, and the press is not consumed.
                if (started.status === 'rejected') return false;

                startInteraction({ kind: 'draw', id: input.id, moved: false, startScreen: input.point });

                return true;
            }

            if (tool === 'connect') {
                const endpoint = acquire(input, undefined, undefined);

                if (endpoint.kind !== 'node') return false;

                return startConnection(input, endpoint, true);
            }

            // Transform handles come first: they sit on top of the selection.
            const handles = computeEditHandles(host.editor, zoom());
            const radius = HANDLE_RADIUS / zoom();
            let nearest: { h: DiagramEditHandle; d: number } | null = null;

            for (const h of handles) {
                const d = distance(h.point, world);

                if (d <= radius && (!nearest || d < nearest.d)) nearest = { h, d };
            }

            // A port that sits on an edge-midpoint handle wins: corners keep their handle, edges give way to the connection.
            const edgeHandle = nearest !== null && /^resize-[nesw]$/.test(nearest.h.id);

            if (edgeHandle) {
                const z0 = zoom();
                const hoveredNode = host.scene().pick(world, PICK_TOLERANCE / z0);
                const portHere = host.connections.pick(world, { radius: HANDLE_RADIUS / z0, tolerance: 0, exposedNodeIds: exposedNodes(hoveredNode?.kind === 'node' ? hoveredNode.id : undefined) });

                if (portHere.kind === 'node' && portHere.portId !== undefined && startConnection(input, portHere, false)) return true;
            }

            if (nearest?.h.available && startHandleGesture(nearest.h.id, input)) return true;

            if (tryHandle(input)) return true;

            // A port of a selected, focused or hovered node starts a connection without switching tools.
            const z = zoom();
            const hovered = host.scene().pick(world, PICK_TOLERANCE / z);
            const port = host.connections.pick(world, { radius: host.portHitRadius() / z, tolerance: 0, exposedNodeIds: exposedNodes(hovered?.kind === 'node' ? hovered.id : undefined) });

            if (port.kind === 'node' && port.portId !== undefined && startConnection(input, port, false)) return true;

            const hit = hovered;

            if (hit) {
                if (input.additive) {
                    host.select([hit.id], 'toggle');
                    gesture = { kind: 'idle', id: input.id };

                    return true;
                }

                if (!host.selectedIds().includes(hit.id)) host.select([hit.id], 'replace');

                if (input.detail === 2 && hit.kind === 'node') {
                    const link = host.store.getRecord('nodes', hit.id)?.link;

                    if (link) host.setNavigationTarget({ pageId: link.pageId, ...(link.nodeId !== undefined ? { nodeId: link.nodeId } : {}) });
                }

                gesture = { kind: 'press', id: input.id, startScreen: input.point, startWorld: world, hit, additive: false, type: input.type };

                return true;
            }

            // Empty canvas: a mouse press waits to become a marquee, a touch press to become a pan.
            gesture = { kind: 'press', id: input.id, startScreen: input.point, startWorld: world, hit: null, additive: input.additive === true, type: input.type };

            return true;
        },

        move(input) {
            if (stickyConnection && (!gesture || gesture.id !== input.id)) {
                controller.hoverConnection(input);

                return;
            }

            const g = gesture;

            if (!g || g.id !== input.id) return;

            switch (g.kind) {
                case 'press': {
                    if (distance(g.startScreen, input.point) < host.dragThreshold()) return;

                    if (g.hit) {
                        // A connector body does not drag; a node does when the editor allows it.
                        if (g.hit.kind === 'node' && startMove(g)) updateMove(gesture as Extract<Gesture, { kind: 'move' }>, input);
                        else gesture = { kind: 'idle', id: g.id };

                        return;
                    }

                    if (g.type === 'touch') {
                        startInteraction({ kind: 'pan', id: g.id, last: g.startScreen, moved: false, clearOnClick: !g.additive, startScreen: g.startScreen });
                        controller.move(input);

                        return;
                    }

                    startInteraction({ kind: 'marquee', id: g.id, startWorld: g.startWorld, base: g.additive ? host.selectedIds() : [], additive: g.additive, moved: false });
                    updateMarquee(gesture as Extract<Gesture, { kind: 'marquee' }>, input);

                    return;
                }
                case 'move':
                    updateMove(g, input);

                    return;
                case 'resize':
                    updateResize(g, input);

                    return;
                case 'rotate':
                    updateRotate(g, input);

                    return;
                case 'marquee':
                    updateMarquee(g, input);

                    return;
                case 'pan': {
                    const dx = input.point.x - g.last.x;
                    const dy = input.point.y - g.last.y;

                    if (!g.moved && distance(g.startScreen, input.point) < host.dragThreshold()) return;

                    g.moved = true;
                    g.last = input.point;
                    host.panBy(dx, dy);

                    return;
                }
                case 'connect': {
                    if (distance(g.startScreen, input.point) >= host.dragThreshold()) g.moved = true;

                    controller.moveConnection(input);

                    return;
                }
                case 'draw': {
                    if (!g.moved && distance(g.startScreen, input.point) < host.dragThreshold()) return;

                    g.moved = true;
                    host.drawing?.editor.update(worldOf(input));

                    return;
                }
                case 'handle': {
                    g.moved = true;
                    host.connections.updateHandleEdit(worldOf(input));
                    host.changed();

                    return;
                }
                default:
                    return;
            }
        },

        end(input) {
            const g = gesture;

            if (!g || g.id !== input.id) return;

            switch (g.kind) {
                case 'press':
                    // A plain click on empty canvas clears the selection; a click on an item already selected it.
                    if (!g.hit && !g.additive) host.select([], 'replace');

                    finishGesture();

                    return;
                case 'move':
                case 'resize':
                case 'rotate':
                    host.editor.finish();
                    finishGesture();

                    return;
                case 'marquee':
                    if (!g.moved && !g.additive) host.select([], 'replace');

                    finishGesture();

                    return;
                case 'pan':
                    if (!g.moved && g.clearOnClick) host.select([], 'replace');

                    finishGesture();

                    return;
                case 'connect':
                    controller.endConnection(input);

                    return;
                case 'draw':
                    if (g.moved) host.drawing?.editor.finish(worldOf(input));
                    else host.drawing?.editor.cancel();

                    finishGesture();

                    return;
                case 'handle':
                    host.connections.finishHandleEdit();
                    finishGesture();

                    return;
                default:
                    finishGesture();
            }
        },

        cancel(id) {
            const g = gesture;

            if (id !== undefined && g && g.id !== id) return;

            if (!g && !stickyConnection) return;

            if (g?.kind === 'move' || g?.kind === 'resize' || g?.kind === 'rotate') host.editor.cancel();

            if (g?.kind === 'connect' || g?.kind === 'handle' || stickyConnection) host.connections.cancel();

            if (g?.kind === 'draw') host.drawing?.editor.cancel();

            if (g?.kind === 'marquee') host.select(g.base, 'replace');

            stickyConnection = false;
            finishGesture();
        },

        beginHandle(handleId, input) {
            if (gesture) controller.cancel();

            return startHandleGesture(handleId, input);
        },

        beginConnection(input, acquired) {
            if (gesture) controller.cancel();

            const selected = host.selectedIds();

            // On a selected connector's end handle the same gesture edits the endpoint instead of creating a connector.
            if (acquired === undefined && selected.length === 1 && host.store.getRecord('connectors', selected[0]) && tryHandle(input)) return true;

            const endpoint = acquire(input, acquired);

            if (endpoint.kind !== 'node') return false;

            return startConnection(input, endpoint, false);
        },

        moveConnection(input, acquired) {
            if (!gesture || (gesture.kind !== 'connect' && gesture.kind !== 'handle') || gesture.id !== input.id) return;

            if (gesture.kind === 'handle') {
                host.connections.updateHandleEdit(worldOf(input));

                return;
            }

            gesture.moved = gesture.moved || distance(gesture.startScreen, input.point) >= host.dragThreshold();
            host.connections.update(acquire(input, acquired), worldOf(input));
            host.changed();
        },

        hoverConnection(input, acquired) {
            if (!host.connections.active) return;

            host.connections.update(acquire(input, acquired), worldOf(input));
            host.changed();
        },

        endConnection(input, acquired) {
            const g = gesture;

            if (!g || g.kind !== 'connect' || g.id !== input.id) return;

            // A press-and-release without travel on the connect tool stays open for a second click; elsewhere it is a cancelled drag.
            if (!g.moved && g.sticky && host.connections.getSnapshot().status === 'preview') {
                stickyConnection = true;
                gesture = null;
                host.setInteracting(false);
                host.changed();

                return;
            }

            if (!g.moved) {
                host.connections.cancel();
                finishGesture();

                return;
            }

            host.connections.finish(acquire(input, acquired), worldOf(input));
            finishGesture();
        },

        activateConnection(endpoint) {
            if (host.connections.active) {
                stickyConnection = false;
                host.connections.finish(endpoint);
                host.changed();

                return;
            }

            const state = host.connections.begin(endpoint);

            stickyConnection = state.status === 'preview';
            host.changed();
        }
    };

    return controller;
}
