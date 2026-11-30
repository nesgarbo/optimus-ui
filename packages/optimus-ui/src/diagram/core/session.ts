/**
 * The diagram session: one local authority over a store and one page. It owns selection, focus, tools, the camera, aids, previews and the
 * geometry cache, and it hosts the editors, the clipboard and the command registry. Selection and viewport never create undo entries;
 * a pointer gesture previews and ends in one transaction.
 *
 * @module diagram/core/session
 */
import type {
    DiagramBounds,
    DiagramClipboardController,
    DiagramClipboardState,
    DiagramClipboardTransport,
    DiagramCommit,
    DiagramConnectionPathType,
    DiagramDrawingSpec,
    DiagramEditAvailability,
    DiagramEditCommand,
    DiagramEditHandle,
    DiagramEditResult,
    DiagramEndpoint,
    DiagramGuide,
    DiagramFrameOptions,
    DiagramKeyInput,
    DiagramNodePreview,
    DiagramPasteTarget,
    DiagramPoint,
    DiagramReadonly,
    DiagramSceneCache,
    DiagramSceneOptions,
    DiagramSelectionMode,
    DiagramSession,
    DiagramSessionOptions,
    DiagramSessionState,
    DiagramSessionTool,
    DiagramStore,
    DiagramTransactionResult,
    DiagramViewportState,
    DiagramWheelInput
} from '@openng/optimus-ui/types/diagram';
import { createDiagramClipboardController } from './clipboard';
import { createDiagramCommandRegistry } from './commands';
import { createDiagramConnectionEditor } from './connection-editor';
import { createDiagramEditor } from './editor';
import { createDiagramContentEditor } from './editor-content';
import { createDiagramDrawingEditor } from './drawing-editor';
import { boundsCenter, unionAllBounds } from './geometry';
import { createDiagramSceneCache } from './scene';
import { computeEditHandles, createGestureController } from './session-gestures';
import { AVAILABLE, combineAvailability, createIdFactory, denied, diag, Emitter, freeze, nextSessionToken, rejection } from './session-support';
import { normalizeAidOptions } from './snap';
import { createDiagramStructureEditor } from './structure-editor';
import { transactThroughApproval } from './notation-approval';
import { createDiagramSwimlaneEditor } from './swimlane-editor';
import { constrainView, fitView, frameView, panView, resolveNavigation, revealView, screenToWorld, viewsEqual, worldToScreen, zoomView, ZOOM_STEP, DEFAULT_FIT_PADDING, type ResolvedNavigation } from './viewport';

const DEFAULT_PORT_RADIUS = 22;
const DEFAULT_DRAG_THRESHOLD = 4;
const WHEEL_ZOOM_RATE = 0.0025;
const REMEMBERED_REMOVALS = 20;

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

const isPositiveSize = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;

/**
 * Creates a session over `store` for `pageId`. The page must exist; an unknown page gives an empty scene, which hosts may use while loading.
 * Dispose the session before the store it was made for.
 */
export function createDiagramSession(store: DiagramStore, pageId: string, options: DiagramSessionOptions = {}): DiagramSession {
    const token = nextSessionToken();
    const nextId = createIdFactory(token);
    const origin = () => ({ kind: 'user' as const, ...(options.actorId !== undefined ? { actorId: options.actorId } : {}) });

    let page = pageId;
    let navigation: ResolvedNavigation = resolveNavigation(options.navigationOptions);
    let aids = normalizeAidOptions(options.aidOptions);
    let portHitRadius = isPositiveSize(options.portHitRadius) ? options.portHitRadius : DEFAULT_PORT_RADIUS;
    let dragThreshold = isPositiveSize(options.dragThreshold) ? options.dragThreshold : DEFAULT_DRAG_THRESHOLD;
    let disposed = false;

    // Session state
    let selectedIds: readonly string[] = [];
    let selectedLabel: { ownerId: string; labelId: string } | null = null;
    let focusedId: string | null = null;
    let activeEditorId: string | null = null;
    let viewport: DiagramViewportState = { x: 0, y: 0, zoom: 1 };
    let size = { width: options.size?.width ?? 0, height: options.size?.height ?? 0 };
    let activeTool: DiagramSessionTool = 'select';
    let connectionType: DiagramConnectionPathType = options.connectionType ?? 'polyline';
    let guides: readonly DiagramGuide[] = [];
    let marquee: DiagramBounds | null = null;
    let interacting = false;
    let editResult: DiagramEditResult | null = null;
    let editingVersion = 0;
    let connectionVersion = 0;
    let pinned = new Set<string>();
    let navigationRequest: { pageId: string; nodeId?: string } | null = null;
    let removals: { ids: readonly string[]; focusedId: string | null }[] = [];

    const emitter = new Emitter<DiagramReadonly<DiagramSessionState>>();
    let snapshot: DiagramReadonly<DiagramSessionState> | null = null;

    const invalidate = () => {
        snapshot = null;
    };

    const notify = () => {
        if (disposed) return;

        invalidate();
        emitter.emit(getSnapshot());
    };

    const getSnapshot = (): DiagramReadonly<DiagramSessionState> =>
        (snapshot ??= freeze({
            pageId: page,
            selectedIds,
            selectedLabel,
            focusedId,
            activeEditorId,
            viewport: { ...viewport },
            size: { ...size },
            activeTool,
            connectionType,
            guides,
            marquee,
            interacting,
            editResult,
            editingVersion,
            connectionVersion
        } as DiagramSessionState));

    // Geometry. The previews map is the one the scene reads; the session mutates it in place and invalidates the nodes it touched.
    const previews = new Map<string, DiagramNodePreview>();
    let sceneOptions: DiagramSceneOptions = options.scene ?? {};
    const makeScene = (id: string) => createDiagramSceneCache(store.getSnapshot(), id, { ...sceneOptions, previews });
    let geometry: DiagramSceneCache = makeScene(page);

    const setPreviews = (next: ReadonlyMap<string, DiagramNodePreview> | null) => {
        const touched = new Set<string>(previews.keys());

        previews.clear();

        if (next) for (const [id, value] of next) previews.set(id, value);

        for (const id of previews.keys()) touched.add(id);

        if (touched.size) geometry.invalidate([...touched]);

        notify();
    };

    // The editors
    const editor = createDiagramEditor({
        store,
        getScene: () => geometry,
        getSelection: () => selectedIds,
        setPreviews,
        nextId,
        origin,
        options: options.editingOptions,
        notationModules: options.notationModules ?? store.notationModules,
        onCreated: (ids) => select(ids, 'replace'),
        onResult: (result) => {
            editResult = result;
            editingVersion++;
            notify();
        }
    });

    const structure = createDiagramStructureEditor({
        store,
        getScene: () => geometry,
        policy: editor.policy,
        nextId,
        origin,
        onResult: (result) => {
            editResult = result;
            editingVersion++;
            notify();
        }
    });

    const content = createDiagramContentEditor({ store, policy: editor.policy, nextId, origin });

    const swimlanes = createDiagramSwimlaneEditor({
        store,
        getScene: () => geometry,
        policy: editor.policy,
        getPageId: () => page,
        nextId,
        origin,
        onResult: (result) => {
            editResult = result;
            editingVersion++;
            notify();
        }
    });
    const stopSwimlanes = swimlanes.subscribe(() => notify());

    let drawingSpec: DiagramDrawingSpec | null = null;
    const drawing = createDiagramDrawingEditor({
        store,
        getScene: () => geometry,
        policy: editor.policy,
        getPageId: () => page,
        creationAvailability: (layerId, parentId) => editor.creationAvailability(layerId, parentId),
        nextId,
        origin,
        onCreated: (ids) => select(ids, 'replace'),
        onResult: (result) => {
            editResult = result;
            editingVersion++;
        }
    });
    const stopDrawing = drawing.subscribe(() => notify());

    const connections = createDiagramConnectionEditor({
        store,
        getScene: () => geometry,
        policy: editor.policy,
        nextId,
        origin,
        getPageId: () => page,
        onCreated: (ids) => select(ids, 'replace'),
        onChange: () => {
            connectionVersion++;
            notify();
        },
        subscribePolicyChanges: (l) => editor.subscribePolicyChanges(l),
        options: options.connectionOptions,
        connectionType
    });

    // Clipboard: one controller per page, behind a stable facade that adds the editor's policy.
    let transport: DiagramClipboardTransport | undefined = options.clipboardTransport;
    // A pasted connector with a free end is allowed only when the connection policy allows free endpoints.
    let clipboardDangling: 'allow' | 'reject' = options.connectionOptions?.allowDangling ? 'allow' : 'reject';
    const clipboardEmitter = new Emitter<DiagramReadonly<DiagramClipboardState>>();
    let clipboardController: DiagramClipboardController;
    let stopClipboard: () => void = () => undefined;

    const makeClipboard = () => {
        stopClipboard();
        clipboardController?.dispose();

        clipboardController = createDiagramClipboardController({
            store,
            pageId: page,
            getSelection: () => selectedIds,
            transport,
            getDangling: () => clipboardDangling,
            notationModules: options.notationModules ?? store.notationModules,
            origin: origin(),
            createRequestId: () => nextId('clipboard'),
            transact: transactThroughApproval(store, () => session)
        });
        stopClipboard = (() => {
            const off = clipboardController.subscribe((s) => clipboardEmitter.emit(s));

            return () => void off();
        })();
    };

    makeClipboard();

    const selectCreated = (result: DiagramEditResult) => {
        const created = result.createdIds;

        if (result.status !== 'committed' || !created?.length) return;

        const model = store.getSnapshot();
        const set = new Set(created);
        // Only the roots of a pasted graph are selected: a child follows its parent.
        const roots = created.filter((id) => {
            const node = model.nodes.find((n) => n.id === id);

            return node ? node.parentId === undefined || !set.has(node.parentId) : model.connectors.some((c) => c.id === id);
        });

        select(roots, 'replace');
    };

    const pasteTargetCheck = (target?: DiagramPasteTarget): DiagramEditAvailability => {
        const model = store.getSnapshot();
        const layerId = target?.layerId ?? model.layers.find((l) => l.pageId === page && l.visible !== false && !l.locked)?.id;

        return layerId ? editor.creationAvailability(layerId, target?.parentId) : denied(diag('invalid-reference', '/target', 'The page has no visible, unlocked layer to paste into.'));
    };

    const clipboard: DiagramClipboardController = {
        getSnapshot: () => clipboardController.getSnapshot(),
        subscribe(listener) {
            const off = clipboardEmitter.subscribe(listener);

            return () => {
                off();

                return true;
            };
        },
        configure(next) {
            transport = next;
            clipboardController.configure(next);
        },
        availability(kind, ids, requireTransport) {
            const base = clipboardController.availability(kind, ids, requireTransport);

            if (kind === 'copy') return base;

            const policy = kind === 'cut' ? editor.availability({ kind: 'delete' }, ids) : kind === 'duplicate' ? editor.availability({ kind: 'duplicate' }, ids) : pasteTargetCheck();

            return combineAvailability(base, policy);
        },
        capture: (ids) => clipboardController.capture(ids),
        pasteText(text, target) {
            const blocked = pasteTargetCheck(target);

            if (!blocked.available) return rejection(nextId('clipboard'), store.revision, blocked.diagnostics);

            const result = clipboardController.pasteText(text, target);

            selectCreated(result);

            return result;
        },
        duplicate(ids, offset) {
            const blocked = editor.availability({ kind: 'duplicate' }, ids);

            if (!blocked.available) return rejection(nextId('clipboard'), store.revision, blocked.diagnostics);

            const result = clipboardController.duplicate(ids, offset);

            selectCreated(result);

            return result;
        },
        async run(kind, override, target) {
            const blocked = clipboard.availability(kind, undefined, false);

            if (kind !== 'copy' && !blocked.available && !(blocked.diagnostics.length === 1 && blocked.diagnostics[0].path === '/transport')) {
                // A policy refusal never reaches the transport; a missing transport is reported by the controller itself.
                const policy = kind === 'cut' ? editor.availability({ kind: 'delete' }) : pasteTargetCheck(target);

                if (!policy.available) return clipboardController.getSnapshot();
            }

            const state = await clipboardController.run(kind, override, target);

            if (kind === 'paste' && state.result) selectCreated(state.result);

            return state;
        },
        cancel: (status) => clipboardController.cancel(status),
        dispose() {
            clipboardController.dispose();
        }
    };

    // Selection, focus and visibility
    const visibleEntity = (id: string): boolean => geometry.isVisible(id);

    const setSelection = (next: readonly string[]) => {
        const changed = !sameList(next, selectedIds);

        if (!changed && !selectedLabel) return;

        selectedIds = next;
        selectedLabel = null;
        notify();
    };

    function select(ids: readonly string[], mode: DiagramSelectionMode = 'replace'): void {
        if (disposed) return;

        const valid: string[] = [];

        for (const id of ids) if (typeof id === 'string' && visibleEntity(id) && !valid.includes(id)) valid.push(id);

        if (mode === 'add') setSelection([...selectedIds, ...valid.filter((id) => !selectedIds.includes(id))]);
        else if (mode === 'toggle') setSelection([...selectedIds.filter((id) => !valid.includes(id)), ...valid.filter((id) => !selectedIds.includes(id))]);
        else setSelection(valid);
    }

    /** Keeps selection, focus and the selected label consistent with the model after every commit. */
    const reconcile = () => {
        const kept = selectedIds.filter(visibleEntity);
        let changed = false;

        if (!sameList(kept, selectedIds)) {
            selectedIds = kept;
            changed = true;
        }

        if (selectedLabel && (!(selectedIds.length === 1 && selectedIds[0] === selectedLabel.ownerId) || !labelsOf(selectedLabel.ownerId).includes(selectedLabel.labelId))) {
            selectedLabel = null;
            changed = true;
        }

        if (focusedId !== null && !visibleEntity(focusedId)) {
            focusedId = null;
            changed = true;
        }

        return changed;
    };

    const labelsOf = (ownerId: string): string[] => (geometry.nodes.get(ownerId) ?? geometry.connectors.get(ownerId))?.labels.map((l) => l.id) ?? [];

    // View helpers
    const setViewport = (next: DiagramViewportState | null): boolean => {
        if (!next || viewsEqual(next, viewport)) return false;

        viewport = next;
        notify();

        return true;
    };

    /** A descendant hidden by a collapsed container is revealed through its nearest visible ancestor; other hidden records stay put. */
    const revealTarget = (id: string): string => {
        let current = geometry.nodes.get(id);

        while (current?.hidden && current.hiddenReason === 'collapse' && current.parentId) {
            const parent = geometry.nodes.get(current.parentId);

            if (!parent) break;

            if (!parent.hidden) return parent.id;

            current = parent;
        }

        return id;
    };
    const boundsOf = (id: string): DiagramBounds | null => {
        const n = geometry.nodes.get(id);

        if (n && !n.hidden) return n.visualBounds;

        const c = geometry.connectors.get(id);

        return c && !c.hidden ? c.worldBounds : null;
    };

    const gestures = createGestureController({
        store,
        scene: () => geometry,
        editor,
        connections,
        view: () => viewport,
        screenToWorld: (p) => screenToWorld(viewport, p),
        tool: () => activeTool,
        aids: () => aids,
        portHitRadius: () => portHitRadius,
        dragThreshold: () => dragThreshold,
        selectedIds: () => selectedIds,
        focusedId: () => focusedId,
        select,
        drawing: { editor: drawing, spec: () => drawingSpec },
        setMarquee: (b) => {
            marquee = b;
        },
        setGuides: (g) => {
            guides = g;
        },
        setInteracting: (v) => {
            interacting = v;
        },
        panBy: (dx, dy) => session.panBy(dx, dy),
        setNavigationTarget: (t) => {
            session.navigationRequest = t;
        },
        changed: notify
    });

    // Commits keep the scene, selection and removal memory in step with the model.
    const rememberRemoval = (commit: DiagramCommit) => {
        const removed = commit.patches.filter((p) => p.kind === 'record' && (p.collection === 'nodes' || p.collection === 'connectors') && p.before !== null && p.after === null && selectedIds.includes(p.id));

        if (removed.length && commit.origin.kind !== 'undo') {
            removals.push({ ids: [...selectedIds], focusedId });

            if (removals.length > REMEMBERED_REMOVALS) removals.shift();
        }
    };

    const restoreRemoval = (commit: DiagramCommit) => {
        if (commit.origin.kind === 'import' || commit.origin.kind === 'remote') {
            removals = [];

            return false;
        }

        if (commit.origin.kind !== 'undo' || !removals.length) return false;

        const last = removals[removals.length - 1];
        const back = commit.patches.some((p) => p.kind === 'record' && p.before === null && p.after !== null && last.ids.includes(p.id));

        if (!back || !last.ids.every(visibleEntity)) return false;

        removals.pop();
        selectedIds = last.ids;
        selectedLabel = null;
        focusedId = last.focusedId !== null && visibleEntity(last.focusedId) ? last.focusedId : focusedId;

        return true;
    };

    const stopCommits = store.subscribeCommits((commit) => {
        if (disposed) return;

        rememberRemoval(commit);
        geometry.update(commit.model);

        restoreRemoval(commit);
        reconcile();
        notify();
    });

    const stopPreviews = store.subscribePreviews((event) => {
        if (disposed) return;

        if (event.value) previews.set(event.nodeId, event.value as DiagramNodePreview);
        else previews.delete(event.nodeId);

        geometry.invalidate([event.nodeId]);
        notify();
    });

    const view = {
        fit: () => session.fit(),
        fitSelection: () => session.fit(selectedIds.length ? selectedIds : undefined) && selectedIds.length > 0,
        zoomBy: (factor: number) => {
            session.zoomAt(viewport.zoom * factor);

            return true;
        },
        selectAll: () => {
            session.selectAll();

            return true;
        },
        setTool: (tool: 'select' | 'pan' | 'connect') => session.setTool(tool)
    };

    const commands = createDiagramCommandRegistry({
        store,
        editor,
        clipboard,
        structure,
        connections,
        content,
        getContext: () => ({ pageId: page, selectedIds, focusedId }),
        nextId,
        undo: () => session.undo(),
        redo: () => session.redo(),
        view,
        legacyShortcuts: () => editor.shortcuts as never
    });

    if (options.commandShortcuts) commands.configureShortcuts(options.commandShortcuts);

    for (const definition of options.commands ?? []) commands.register(definition, true);

    // Spatial focus navigation
    const centerOf = (id: string): DiagramPoint | null => {
        const b = geometry.nodes.get(id)?.worldBounds ?? geometry.connectors.get(id)?.worldBounds;

        return b ? boundsCenter(b) : null;
    };

    const ensureVisible = (id: string) => {
        const b = boundsOf(id);

        if (!b || size.width <= 0 || size.height <= 0) return;

        const a = worldToScreen(viewport, { x: b.x, y: b.y });
        const z = worldToScreen(viewport, { x: b.x + b.width, y: b.y + b.height });

        if (a.x < 0 || a.y < 0 || z.x > size.width || z.y > size.height) session.reveal(id);
    };

    const navigateTo = (id: string | null): string | null => {
        if (id === null || id === focusedId || !visibleEntity(id)) return null;

        focusedId = id;
        notify();
        ensureVisible(id);

        return id;
    };

    const session: DiagramSession = {
        get pageId() {
            return page;
        },
        store,
        get geometry() {
            return geometry;
        },
        editor,
        clipboard,
        connections,
        content,
        structure,
        swimlanes,
        drawing,
        get drawingSpec() {
            return drawingSpec;
        },
        commands,

        get rotating() {
            return gestures.rotating;
        },
        get aidOptions() {
            return aids;
        },
        set aidOptions(value) {
            session.configureAids(value);
        },
        get pinnedIds() {
            return [...pinned];
        },
        get modelRevision() {
            return store.revision;
        },
        navigationTarget(sourceId) {
            const link = store.getRecord('nodes', sourceId)?.link;

            return link ? { pageId: link.pageId, ...(link.nodeId !== undefined ? { nodeId: link.nodeId } : {}) } : null;
        },
        get navigationRequest() {
            return navigationRequest;
        },
        set navigationRequest(value) {
            navigationRequest = value ? { ...value } : null;
            notify();
        },

        configure(next) {
            if (disposed || !next) return;

            gestures.cancel();

            if (next.navigationOptions) {
                navigation = resolveNavigation(next.navigationOptions);
                setViewport(constrainView({ ...viewport, zoom: Math.min(navigation.maxZoom, Math.max(navigation.minZoom, viewport.zoom)) }, size, navigation));
            }

            if (next.editingOptions) editor.configure(next.editingOptions);

            if (next.aidOptions) {
                aids = normalizeAidOptions(next.aidOptions);
                guides = [];
            }

            if (next.connectionOptions || next.connectionType) {
                if (next.connectionType) connectionType = next.connectionType;

                clipboardDangling = next.connectionOptions?.allowDangling ? 'allow' : 'reject';
                connections.configure(next.connectionOptions ?? {}, connectionType);
            }

            if (next.commandShortcuts) commands.configureShortcuts(next.commandShortcuts);

            for (const definition of next.commands ?? []) commands.register(definition, true);

            if ('clipboardTransport' in next) clipboard.configure(next.clipboardTransport);

            if (next.scene) session.configureScene(next.scene);

            if (next.size) session.resize(next.size.width, next.size.height);

            if (isPositiveSize(next.portHitRadius)) portHitRadius = next.portHitRadius;

            if (isPositiveSize(next.dragThreshold)) dragThreshold = next.dragThreshold;

            notify();
        },

        getSnapshot,
        subscribe: (listener) => emitter.subscribe(listener),

        configureScene(next) {
            if (disposed) return;

            sceneOptions = next ?? {};
            geometry.configure({ ...sceneOptions, previews });
            reconcile();
            notify();
        },

        setPage(next) {
            if (disposed || !store.getRecord('pages', next)) return false;

            if (next === page) return true;

            gestures.cancel();
            editor.cancel();
            connections.cancel();
            drawing.cancel();
            swimlanes.cancel();
            geometry.dispose();
            page = next;
            geometry = makeScene(next);
            makeClipboard();
            selectedIds = [];
            selectedLabel = null;
            focusedId = null;
            guides = [];
            marquee = null;
            viewport = { x: 0, y: 0, zoom: 1 };
            removals = [];
            notify();

            return true;
        },

        setActiveEditor(id) {
            activeEditorId = id;
            notify();
        },

        pin(ids) {
            pinned = new Set([...pinned, ...ids]);
            notify();
        },

        unpin(ids) {
            pinned = ids ? new Set([...pinned].filter((id) => !ids.includes(id))) : new Set();
            notify();
        },

        select,

        selectAll() {
            select(
                [...geometry.nodes.values(), ...geometry.connectors.values()].filter((e) => !e.hidden).map((e) => e.id),
                'replace'
            );
        },

        selectLabel(ownerId, labelId) {
            if (disposed || !visibleEntity(ownerId) || !labelsOf(ownerId).includes(labelId)) return;

            selectedIds = [ownerId];
            selectedLabel = { ownerId, labelId };
            notify();
        },

        focus(id) {
            if (disposed) return;

            if (id !== null && !visibleEntity(id)) return;

            if (id === focusedId) return;

            focusedId = id;
            notify();
        },

        navigate(direction) {
            if (disposed) return null;

            const order = geometry.orderedIds.filter(visibleEntity);

            if (!order.length) return null;

            if (direction === 'next' || direction === 'previous') {
                const index = focusedId === null ? -1 : order.indexOf(focusedId);
                const next = direction === 'next' ? (index + 1) % order.length : index <= 0 ? order.length - 1 : index - 1;

                return navigateTo(order[next]);
            }

            if (direction === 'source' || direction === 'target') {
                if (focusedId === null) return null;

                const connector = geometry.connectors.get(focusedId);

                if (connector) return navigateTo((direction === 'source' ? connector.sourceNodeId : connector.targetNodeId) ?? null);

                const link = (direction === 'source' ? store.getIncoming(focusedId) : store.getOutgoing(focusedId)).find(visibleEntity);

                return navigateTo(link ?? null);
            }

            if (focusedId === null) return navigateTo(order[0]);

            const from = centerOf(focusedId);

            if (!from) return null;

            // The nearest item in the cone of the arrow wins: distance along the arrow plus twice the sideways offset.
            let best: { id: string; score: number } | null = null;

            for (const id of order) {
                if (id === focusedId) continue;

                const c = centerOf(id);

                if (!c) continue;

                const dx = c.x - from.x;
                const dy = c.y - from.y;
                const along = direction === 'right' ? dx : direction === 'left' ? -dx : direction === 'down' ? dy : -dy;
                const side = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);

                if (along <= 0 || side > along * 2) continue;

                const score = along + side * 2;

                if (!best || score < best.score) best = { id, score };
            }

            return navigateTo(best?.id ?? null);
        },

        setDrawingTool(spec) {
            if (disposed) return;

            gestures.cancel();
            connections.cancel();
            drawing.cancel(undefined, true);
            guides = [];
            drawingSpec = spec ? { ...spec, ...(spec.data ? { data: JSON.parse(JSON.stringify(spec.data)) } : {}) } : null;
            activeTool = spec ? 'draw' : 'select';
            notify();
        },

        setTool(tool) {
            if (disposed || tool === activeTool) return;

            gestures.cancel();
            connections.cancel();
            guides = [];
            activeTool = tool;
            notify();
        },

        setConnectionType(type) {
            if (disposed || !['straight', 'polyline', 'orthogonal', 'bezier'].includes(type)) return;

            connectionType = type;
            gestures.cancel();
            connections.configure(options.connectionOptions ?? {}, type);
            notify();
        },

        configureAids(next) {
            if (disposed) return;

            gestures.cancel();
            aids = normalizeAidOptions(next);
            guides = [];
            notify();
        },

        configureEditing(next) {
            if (disposed) return;

            gestures.cancel();
            editor.configure(next ?? {});
            notify();
        },

        worldToScreen: (p) => worldToScreen(viewport, p),
        screenToWorld: (p) => screenToWorld(viewport, p),

        resize(width, height) {
            if (disposed || !isPositiveSize(width) || !isPositiveSize(height)) return;

            if (width === size.width && height === size.height) return;

            size = { width, height };
            // A resize reapplies the view bounds; it neither refits nor cancels an active gesture.
            viewport = constrainView(viewport, size, navigation);
            notify();
        },

        panBy(x, y) {
            if (!disposed) setViewport(panView(viewport, x, y, size, navigation));
        },

        zoomAt(zoom, anchor) {
            if (!disposed) setViewport(zoomView(viewport, zoom, anchor, size, navigation));
        },

        fit(ids, padding = DEFAULT_FIT_PADDING) {
            if (disposed) return false;

            const wanted = ids ?? [...geometry.nodes.keys(), ...geometry.connectors.keys()];
            const bounds = unionAllBounds(wanted.map(boundsOf).filter((b): b is DiagramBounds => b !== null));
            const next = fitView(bounds, size, padding, navigation);

            if (!next) return false;

            setViewport(next);

            return true;
        },

        frame(id, frameOptions?: DiagramFrameOptions) {
            if (disposed) return false;

            const next = frameView(boundsOf(id), size, frameOptions, navigation);

            if (!next) return false;

            setViewport(next);

            return true;
        },

        reveal(id) {
            if (disposed) return false;

            const next = revealView(viewport, boundsOf(revealTarget(id)), size, navigation);

            if (!next) return false;

            setViewport(next);

            return true;
        },

        wheel(input: DiagramWheelInput) {
            if (disposed) return;

            if (input.command) session.zoomAt(viewport.zoom * Math.exp(-input.deltaY * WHEEL_ZOOM_RATE), input.point);
            else session.panBy(-input.deltaX, -input.deltaY);
        },

        get editHandles(): readonly DiagramEditHandle[] {
            return activeTool === 'select' && !disposed ? computeEditHandles(editor, viewport.zoom) : [];
        },

        beginHandle: (handleId, input) => !disposed && gestures.beginHandle(handleId, input),
        beginPointer: (input) => !disposed && gestures.begin(input),
        movePointer(input) {
            if (!disposed) gestures.move(input);
        },
        endPointer(input) {
            if (!disposed) gestures.end(input);
        },
        cancelPointer(id) {
            if (!disposed) gestures.cancel(id);
        },
        beginConnectionPointer: (input, acquired) => !disposed && gestures.beginConnection(input, acquired),
        moveConnectionPointer(input, acquired) {
            if (!disposed) gestures.moveConnection(input, acquired);
        },
        hoverConnectionPointer(input, acquired) {
            if (!disposed) gestures.hoverConnection(input, acquired);
        },
        endConnectionPointer(input, acquired) {
            if (!disposed) gestures.endConnection(input, acquired);
        },
        activateConnection(endpoint: DiagramEndpoint) {
            if (!disposed) gestures.activateConnection(endpoint);
        },

        runShortcut(input: DiagramKeyInput) {
            if (disposed || !input || typeof input.key !== 'string') return false;

            // A command shortcut is checked before graph navigation.
            if (commands.runShortcut(input)) return true;

            const { key } = input;
            const plain = !input.command && !input.alt;

            if (key === 'Escape') {
                const hadWork = gestures.kind !== null || gestures.sticky || connections.active || editor.active || focusedId !== null;

                gestures.cancel();
                connections.cancel();
                editor.cancel();

                if (focusedId !== null) {
                    focusedId = null;
                    notify();
                }

                return hadWork;
            }

            if (input.command && key.toLowerCase() === 'a' && !input.shift && !input.alt) {
                session.selectAll();

                return true;
            }

            if (!plain) return false;

            if (key.startsWith('Arrow') && !input.shift) return session.navigate(key === 'ArrowUp' ? 'up' : key === 'ArrowDown' ? 'down' : key === 'ArrowLeft' ? 'left' : 'right') !== null;

            if (key === '[' || key === ']') return session.navigate(key === '[' ? 'source' : 'target') !== null;

            if (key === ' ') {
                if (focusedId === null) return false;

                session.select([focusedId], input.shift ? 'toggle' : 'replace');

                return true;
            }

            if (key === 'Enter') {
                if (activeTool === 'connect' && focusedId !== null && geometry.nodes.has(focusedId)) {
                    session.activateConnection({ kind: 'node', nodeId: focusedId });

                    return true;
                }

                if (focusedId !== null) {
                    const target = session.navigationTarget(focusedId);

                    if (target) {
                        session.navigationRequest = target;

                        return true;
                    }
                }

                return focusedId === null ? session.navigate('next') !== null : false;
            }

            if (key === 'Tab') {
                // Traversal stays inside the graph while there is a next item and otherwise yields to the browser's focus order.
                if (focusedId === null) return false;

                const order = geometry.orderedIds.filter(visibleEntity);
                const index = order.indexOf(focusedId);
                const next = input.shift ? index - 1 : index + 1;

                return next >= 0 && next < order.length ? navigateTo(order[next]) !== null : false;
            }

            if (key === 'c' || key === 'C') {
                if (editor.readOnly) return false;

                session.setTool('connect');

                return true;
            }

            if (key === '+' || key === '=') {
                session.zoomAt(viewport.zoom * ZOOM_STEP);

                return true;
            }

            if (key === '-') {
                session.zoomAt(viewport.zoom / ZOOM_STEP);

                return true;
            }

            if (key === 'Home') return session.fit();

            if (key === 'End') return session.fit(selectedIds.length ? selectedIds : undefined);

            if (key === 'PageDown' || key === 'PageUp') {
                session.panBy(0, (key === 'PageDown' ? -1 : 1) * size.height * 0.8);

                return true;
            }

            return false;
        },

        edit: (command: DiagramEditCommand, ids) => (disposed ? rejection(nextId('tx'), store.revision, diag('disposed', '', 'The session is disposed.')) : editor.execute(command, ids)),
        availability: (command, ids) => (disposed ? denied(diag('disposed', '', 'The session is disposed.')) : editor.availability(command, ids)),
        beginEdit: (command, ids) => editor.begin(command, ids),
        updateEdit: (command) => editor.update(command),
        finishEdit: () => editor.finish(),

        deleteSelection: () => session.edit({ kind: 'delete' }),

        undo() {
            return replay('undo');
        },
        redo() {
            return replay('redo');
        },

        dispose() {
            if (disposed) return;

            // Gestures end first so that no preview outlives the editors, and the editors go before the session's own wiring.
            gestures.cancel();
            commands.dispose();
            content.dispose();
            structure.dispose();
            swimlanes.dispose();
            stopSwimlanes();
            drawing.dispose();
            stopDrawing();
            connections.dispose();
            editor.dispose();
            clipboard.dispose();
            stopClipboard();
            stopCommits();
            stopPreviews();
            previews.clear();
            geometry.dispose();
            disposed = true;
            emitter.clear();
            clipboardEmitter.clear();
        }
    };

    function replay(direction: 'undo' | 'redo'): DiagramTransactionResult {
        const id = nextId(direction);

        if (disposed) return rejection(id, store.revision, diag('disposed', '', 'The session is disposed.'));

        const allowed = combineAvailability(editor.historyAvailability(direction), AVAILABLE);

        if (!allowed.available) return rejection(id, store.revision, allowed.diagnostics);

        // An edit in flight is dropped first: replaying history under a live preview would leave it pointing at old geometry.
        gestures.cancel();
        editor.cancel();

        const result = direction === 'undo' ? store.undo(id) : store.redo(id);

        editResult = result as DiagramEditResult;
        editingVersion++;
        notify();

        return result;
    }

    return session;
}
