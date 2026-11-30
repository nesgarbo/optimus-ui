import { NgTemplateOutlet } from '@angular/common';
import { assertInInjectionContext, booleanAttribute, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ErrorHandler, forwardRef, inject, input, model, output, signal, untracked, ViewEncapsulation } from '@angular/core';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import type {
    DiagramAidOptions,
    DiagramCommandDefinition,
    DiagramCommit,
    DiagramConnectionOptions,
    DiagramConnectionPathType,
    DiagramEditingOptions,
    DiagramKeyInput,
    DiagramModel,
    DiagramNavigationOptions,
    DiagramRoutingTicket,
    DiagramPassThrough,
    DiagramReadonly,
    DiagramSceneCache,
    DiagramSceneOptions,
    DiagramSession,
    DiagramSessionOptions,
    DiagramShape,
    DiagramStore,
    DiagramStoreOptions,
    DiagramSymbolDefinition,
    DiagramSymbolRegistry
} from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT, type DiagramContentAvailability, type DiagramContext, type DiagramMeasurements } from './context';
import { createDiagramSession } from './core/session';
import { createDiagramStore } from './core/store';
import { diagramSymbolSceneOptions } from './core/symbols-scene';
import { DIAGRAM_OVERLAYS, DIAGRAM_REGISTRY, DiagramOverlayHost, DiagramRegistry } from './diagram-internal';
import { DiagramMeasurementsImpl } from './diagram-measurements';
import { DiagramStyle } from './style/diagramstyle';
import { resolveDiagramText, type DiagramText } from './text';

interface Runtime {
    store: DiagramStore;
    session: DiagramSession;
    /** The root created the store from `[value]` and disposes it. */
    owned: boolean;
    value: unknown;
    stop: () => void;
}

const EMPTY_MAP: ReadonlyMap<string, DiagramReadonly<DiagramSymbolDefinition>> = new Map();

/**
 * Creates a store from an initial model in an injection context and disposes it with the owner. The model is read once and the same store
 * is returned for the owner's lifetime. Bind it with `[store]`; the roots that borrow it never dispose it.
 */
export function injectDiagramStore(model: DiagramModel, options?: DiagramStoreOptions): DiagramStore {
    assertInInjectionContext(injectDiagramStore);

    const result = createDiagramStore(model, options);

    if (result.ok === false) throw new Error('Invalid diagram model: ' + result.diagnostics.map((d) => `${d.path || '/'} ${d.message}`).join('; '));

    const store = result.value;

    inject(DestroyRef).onDestroy(() => store.dispose());

    return store;
}

/**
 * DiagramRoot connects a store to a session and provides the context every part of the diagram shares. Bind exactly one of `[value]`
 * (the root creates and owns a managed store) or `[store]` (the application owns it), together with the `pageId` to show.
 *
 * A new `[value]` reference creates a fresh store and session; an invalid one is reported to the `ErrorHandler` and the last valid
 * diagram stays. Ordinary edits emit `commit`.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-root',
    exportAs: 'pDiagramRoot',
    standalone: true,
    imports: [NgTemplateOutlet, Bind],
    template: `
        @if (diagnostics().length && (showDefaultDiagnostics() || registry.diagnosticsTemplate())) {
            <div role="alert" [class]="cx('diagnostics')" [pBind]="ptm('diagnostics')">
                @if (registry.diagnosticsTemplate(); as template) {
                    <ng-container *ngTemplateOutlet="template; context: diagnosticsContext()" />
                } @else {
                    <ul>
                        @for (item of diagnostics(); track $index) {
                            <li>{{ item.message }}</li>
                        }
                    </ul>
                }
            </div>
        }
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [
        DiagramStyle,
        { provide: PARENT_INSTANCE, useExisting: forwardRef(() => DiagramRoot) },
        { provide: DIAGRAM_CONTEXT, useFactory: (root: DiagramRoot) => root.context, deps: [forwardRef(() => DiagramRoot)] },
        { provide: DIAGRAM_REGISTRY, useFactory: (root: DiagramRoot) => root.registry, deps: [forwardRef(() => DiagramRoot)] },
        { provide: DIAGRAM_OVERLAYS, useFactory: (root: DiagramRoot) => root.overlays, deps: [forwardRef(() => DiagramRoot)] }
    ],
    host: { '[class]': "cx('root')", 'data-scope': 'diagram', 'data-part': 'root' },
    hostDirectives: [Bind]
})
export class DiagramRoot extends BaseComponent<DiagramPassThrough> {
    componentName = 'Diagram';

    /** @internal */
    _componentStyle = inject(DiagramStyle);

    private readonly bindDirectiveInstance = inject(Bind, { self: true });
    private readonly errors = inject(ErrorHandler);
    private readonly destroyRef = inject(DestroyRef);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }

    /**
     * Disable the built-in alert when the application renders and announces the diagnostics itself.
     * @group Props
     */
    readonly showDefaultDiagnostics = input(true, { transform: booleanAttribute });
    /**
     * The model of a root-owned store. A new reference reloads; the same reference keeps edits and history.
     * @group Props
     */
    readonly value = input<DiagramModel | undefined>(undefined);
    /**
     * A store the application owns. The root never disposes it. `store` stays the name of the effective store, so the binding is aliased.
     * @group Props
     */
    // eslint-disable-next-line @angular-eslint/no-input-rename
    readonly borrowed = input<DiagramStore | undefined>(undefined, { alias: 'store' });
    /**
     * The page to show. It must exist in the store.
     * @group Props
     */
    readonly pageId = input.required<string>();
    /**
     * Overrides of the generated wording.
     * @group Props
     */
    readonly text = input<Partial<DiagramText>>({});
    /**
     * What the application says is available at run time; unavailable node content shows a placeholder.
     * @group Props
     */
    readonly contentAvailability = input<DiagramContentAvailability | null>(null);
    /**
     * The symbols nodes can be drawn with.
     * @group Props
     */
    readonly symbols = input<DiagramSymbolRegistry | null>(null);
    /**
     * Presentation inputs of the scene: measurements, routing and shapes.
     * @group Props
     */
    readonly sceneOptions = input<Omit<DiagramSceneOptions, 'previews'>>({});
    /**
     * Grid, rulers and snapping aids of the canvas.
     * @group Props
     */
    readonly aidOptions = input<DiagramAidOptions>({});
    /**
     * Application command definitions added to the registry of the session.
     * @group Props
     */
    readonly commands = input<readonly DiagramCommandDefinition[]>([]);
    /**
     * Replaces the keyboard shortcuts of the command registry. Leave it undefined to keep the registry shortcuts; an empty array disables them.
     * @group Props
     */
    readonly commandShortcuts = input<readonly (DiagramKeyInput & { id: string })[] | undefined>(undefined);
    /**
     * Rules for new connections: dangling, cyclic and self-loop connectors, node capacities, permitted node types and approval.
     * @group Props
     */
    readonly connectionOptions = input<DiagramConnectionOptions>({});
    /**
     * The preference for new connectors.
     * @group Props
     */
    readonly connectionType = model<DiagramConnectionPathType>('polyline');
    /**
     * The editing policy: read-only mode, per-record constraints and the editing shortcuts.
     * @group Props
     */
    readonly editingOptions = input<DiagramEditingOptions>({});
    /**
     * Zoom limits, the zoom ceiling of Fit and the scroll bounds.
     * @group Props
     */
    readonly navigationOptions = input<DiagramNavigationOptions>({});

    /**
     * Emits every commit of the effective store, with the model it produced.
     * @group Emits
     */
    readonly commit = output<DiagramCommit>();
    /**
     * The application is asked to show another page, from a linked node or `followLink`.
     * @group Emits
     */
    readonly navigatePage = output<{ pageId: string; nodeId?: string }>();

    /** @internal */
    readonly registry = new DiagramRegistry();
    /** @internal */
    readonly overlays = new DiagramOverlayHost();

    private readonly state = signal<Runtime | null>(null);
    private readonly modelRev = signal(0);
    private readonly sessionRev = signal(0);
    private readonly sceneRev = signal(0);
    private readonly measureRev = signal(0);
    private readonly symbolRev = signal(0);
    private routingTicket: DiagramRoutingTicket | null = null;

    private readonly owned = new WeakSet<DiagramStore>();
    private placeholder: Runtime | null = null;
    private pendingFrame: number | ReturnType<typeof setTimeout> | null = null;
    private lastScene: { base: unknown; sizes: unknown; ports: unknown; labels: unknown; shapes: ReadonlyMap<string, DiagramShape> | null } | null = null;
    private destroyed = false;

    private readonly measured = new DiagramMeasurementsImpl(() => this.measureRev.update((n) => n + 1));
    /** The root-shared DOM reads, written back to the session as one geometry change. */
    readonly measurements: DiagramMeasurements = this.measured;

    /** The effective store: the one created for `[value]` or the one supplied through `[store]`. Read it again after a reload. */
    readonly store = computed<DiagramStore>(() => this.runtimeOrThrow().store);
    readonly session = computed<DiagramSession>(() => this.runtimeOrThrow().session);
    readonly model = computed(() => {
        this.modelRev();

        return this.store().getSnapshot();
    });
    readonly interaction = computed(() => {
        this.sessionRev();

        return this.session().getSnapshot();
    });
    readonly scene = computed(() => {
        this.sceneRev();

        return this.state() ? this.session().geometry.snapshot() : null;
    });
    readonly geometryVersion = this.sceneRev.asReadonly();
    readonly diagnostics = computed(() => {
        this.sceneRev();

        return this.state() ? this.session().geometry.diagnostics : [];
    });
    readonly wording = computed<DiagramText>(() => resolveDiagramText(this.text()));
    readonly readOnly = computed(() => this.editingOptions().readOnly === true);
    /** Deferred routing: whether it is pending, how many routes and bridges wait, and the cost of the batches settled so far. */
    readonly routingState = computed(() => {
        this.sceneRev();

        const geometry = this.state() ? this.session().geometry : null;
        const metrics = geometry?.routingMetrics ?? { batches: 0, lastMs: 0, maxMs: 0, totalMs: 0 };
        const work = geometry?.routingWork ?? { routes: 0, bridges: 0 };

        return { ...metrics, routes: work.routes, bridges: work.bridges, pending: geometry?.routingPending ?? false, callbacks: { ...metrics } };
    });
    private readonly symbolMap = computed<ReadonlyMap<string, DiagramReadonly<DiagramSymbolDefinition>>>(() => {
        this.symbolRev();

        return this.symbols()?.snapshot ?? EMPTY_MAP;
    });

    /** @internal */
    protected readonly diagnosticsContext = computed(() => {
        const context = { diagnostics: this.diagnostics() };

        return { diagnostics: context.diagnostics, $implicit: context, context };
    });

    /** @internal */
    readonly context: DiagramContext = {
        text: computed(() => this.wording() as unknown as Readonly<Record<string, unknown>>),
        contentAvailability: computed(() => this.contentAvailability()),
        store: this.store,
        model: this.model,
        session: this.session,
        interaction: this.interaction,
        scene: this.scene,
        geometryVersion: this.geometryVersion,
        measurements: this.measurements,
        wording: this.wording,
        symbols: this.symbolMap,
        diagnostics: this.diagnostics,
        readOnly: this.readOnly,
        setConnectionType: (type) => this.setConnectionType(type)
    };

    /** The inputs are bound before this runs, so the first runtime exists before any part reads the context. */
    onInit(): void {
        this.reconcile(this.value(), this.borrowed(), this.pageId());
    }

    constructor() {
        super();

        // Later input changes reconcile here; an unchanged value reference, store and page do nothing.
        effect(() => {
            const value = this.value();
            const store = this.borrowed();
            const page = this.pageId();

            untracked(() => this.reconcile(value, store, page));
        });

        effect((onCleanup) => {
            const registry = this.symbols();

            if (registry) onCleanup(registry.subscribe(() => this.symbolRev.update((n) => n + 1)));
        });

        effect(() => {
            const options = this.editingOptions();

            untracked(() => this.state()?.session.configureEditing(options));
        });
        effect(() => {
            const options = this.aidOptions();

            untracked(() => this.state()?.session.configureAids(options));
        });
        effect(() => {
            const options = this.navigationOptions();

            untracked(() => this.state()?.session.configure({ navigationOptions: options }));
        });
        effect(() => {
            const options = this.connectionOptions();

            untracked(() => this.state()?.session.configure({ connectionOptions: options, connectionType: this.connectionType() }));
        });
        effect(() => {
            const type = this.connectionType();

            untracked(() => {
                const session = this.state()?.session;

                if (session && session.getSnapshot().connectionType !== type) session.setConnectionType(type);
            });
        });
        effect(() => {
            const commands = this.commands();

            untracked(() => {
                if (commands.length) this.state()?.session.configure({ commands });
            });
        });
        effect(() => {
            const shortcuts = this.commandShortcuts();

            untracked(() => {
                const session = this.state()?.session;

                if (!session) return;

                if (shortcuts) session.configure({ commandShortcuts: shortcuts });
                else if (session.commands.hasCustomShortcuts) session.commands.configureShortcuts(undefined);
            });
        });

        // The scene follows the symbol registry, the measurements and the application's own options.
        effect(() => {
            this.model();
            this.symbolMap();
            this.sceneOptions();
            this.measureRev();

            untracked(() => this.pushScene());
        });

        this.destroyRef.onDestroy(() => this.teardown());
    }

    /**
     * Emits `navigatePage` with the page reference a node links to. Nothing happens for a node without a link.
     * @group Method
     */
    followLink(id: string): void {
        const link = this.store().getRecord('nodes', id)?.link;

        if (link) this.navigatePage.emit({ pageId: link.pageId, ...(link.nodeId !== undefined ? { nodeId: link.nodeId } : {}) });
    }

    /**
     * Sets the preference for new connectors, on the model and on the live session.
     * @group Method
     */
    setConnectionType(type: DiagramConnectionPathType): void {
        this.connectionType.set(type);
        this.state()?.session.setConnectionType(type);
    }

    // ---- ownership -------------------------------------------------------------------------------------------------

    private runtimeOrThrow(): Runtime {
        const state = this.state();

        if (!state) throw new Error('DiagramRoot has no store yet: read it after the inputs are initialized, not in a constructor.');

        return state;
    }

    private report(message: string): void {
        this.errors.handleError(new Error(`DiagramRoot: ${message}`));
    }

    private reconcile(value: DiagramModel | undefined | null, store: DiagramStore | undefined | null, page: string): void {
        if (this.destroyed) return;

        const current = this.state();

        // Exactly one source is supplied. `undefined` is absent; `null` is an error.
        if (value === null || store === null) return this.invalid('The value and the store inputs do not accept null.', page);

        if (value !== undefined && store !== undefined) return this.invalid('Supply exactly one of the value and the store inputs, not both.', page);

        if (value === undefined && store === undefined) return this.invalid('Supply one of the value and the store inputs.', page);

        if (store !== undefined) {
            if (current && current.store === store && !current.owned) return this.changePage(current, page);

            if (this.owned.has(store)) return this.invalid('A root cannot borrow a store it created itself.', page);

            if (!store.getRecord('pages', page)) return this.invalid(`The page "${page}" is not in the store.`, page);

            this.adopt({ store, owned: false, value: undefined }, page);

            return;
        }

        if (current && current.owned && current.value === value && !this.placeholder) return this.changePage(current, page);

        // The candidate is validated, and so is the page, before any active work is cancelled.
        const result = createDiagramStore(value);

        if (result.ok === false) return this.invalid('The model is not valid: ' + result.diagnostics.map((d) => `${d.path || '/'} ${d.message}`).join('; '), page);

        if (!result.value.getRecord('pages', page)) {
            result.value.dispose();

            return this.invalid(`The page "${page}" is not in the model.`, page);
        }

        this.owned.add(result.value);
        this.adopt({ store: result.value, owned: true, value }, page);
    }

    private changePage(current: Runtime, page: string): void {
        if (current.session.pageId === page) return;

        if (!current.store.getRecord('pages', page)) return this.invalid(`The page "${page}" is not in the store.`, page);

        current.session.setPage(page);
        // The session keeps its identity but its scene is a new one.
        this.sceneRev.update((n) => n + 1);
        this.sessionRev.update((n) => n + 1);
    }

    /** Reports the problem and keeps the last valid diagram. Without one an inert empty diagram stands in. */
    private invalid(message: string, page: string): void {
        this.report(message);

        if (this.state()) return;

        const id = page || 'page';
        const empty = createDiagramStore({ schemaVersion: 1, id: 'diagram-empty', pages: [{ id, name: 'Page' }], layers: [{ id: 'layer', pageId: id, name: 'Layer' }], nodes: [], connectors: [] });

        if (empty.ok === false) return;

        this.owned.add(empty.value);
        this.adopt({ store: empty.value, owned: true, value: undefined }, id);
        this.placeholder = this.state();
    }

    private adopt(next: { store: DiagramStore; owned: boolean; value: unknown }, page: string): void {
        const previous = this.state();
        const session = createDiagramSession(next.store, page, this.sessionOptions(next.store));
        const runtime: Runtime = { ...next, session, stop: () => undefined };

        runtime.stop = this.attach(runtime);
        this.placeholder = null;

        // The old session goes before its store; a borrowed store stays alive.
        this.state.set(runtime);
        this.measurements.bind(session);
        this.modelRev.update((n) => n + 1);
        this.sessionRev.update((n) => n + 1);
        this.sceneRev.update((n) => n + 1);
        this.lastScene = null;

        if (previous) this.release(previous);
    }

    private release(runtime: Runtime): void {
        runtime.session.geometry.cancelRouting();
        runtime.stop();
        runtime.session.dispose();

        if (runtime.owned) runtime.store.dispose();
    }

    private teardown(): void {
        this.destroyed = true;

        const runtime = this.state();

        if (this.pendingFrame !== null) {
            if (typeof this.pendingFrame === 'number' && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.pendingFrame);
            else clearTimeout(this.pendingFrame);
        }

        this.measurements.bind(null);
        this.measurements.dispose();

        if (runtime) this.release(runtime);
    }

    private sessionOptions(store: DiagramStore): DiagramSessionOptions {
        return untracked(() => ({
            navigationOptions: this.navigationOptions(),
            editingOptions: this.editingOptions(),
            aidOptions: this.aidOptions(),
            connectionOptions: this.connectionOptions(),
            connectionType: this.connectionType(),
            commands: this.commands(),
            ...(this.commandShortcuts() ? { commandShortcuts: this.commandShortcuts() } : {}),
            scene: this.compose(store.getSnapshot())
        }));
    }

    /** Wires a runtime to the signals: commits, session state and scene changes. Returns what unwires it. */
    private attach(runtime: Runtime): () => void {
        const { store, session } = runtime;
        let geometry: DiagramSceneCache = session.geometry;
        let stopGeometry = geometry.subscribe(() => this.onGeometry(runtime));

        // The session registered its own commit listener first, so its scene is already current here.
        const stopCommits = store.subscribeCommits((commit) => {
            if (this.state() !== runtime && this.state() !== null) return;

            this.modelRev.update((n) => n + 1);
            this.commit.emit(commit);
        });

        const stopSession = session.subscribe((snapshot) => {
            if (session.geometry !== geometry) {
                stopGeometry();
                geometry = session.geometry;
                stopGeometry = geometry.subscribe(() => this.onGeometry(runtime));
                this.sceneRev.update((n) => n + 1);
            }

            this.sessionRev.update((n) => n + 1);

            if (snapshot.connectionType !== untracked(this.connectionType)) this.connectionType.set(snapshot.connectionType);

            const target = session.navigationRequest;

            if (target) {
                session.navigationRequest = null;
                this.navigatePage.emit(target);
            }
        });

        return () => {
            stopCommits();
            stopSession();
            stopGeometry();
        };
    }

    private onGeometry(runtime: Runtime): void {
        this.sceneRev.update((n) => n + 1);

        if (runtime.session.geometry.routingPending) this.scheduleRouting(runtime);
    }

    /** Routes the host left provisional are settled in one batch on the next frame, under a ticket that goes stale when anything changes. */
    private scheduleRouting(runtime: Runtime): void {
        if (this.destroyed) return;

        this.routingTicket = runtime.session.geometry.prepareRouting();

        if (this.pendingFrame !== null) return;

        const run = () => {
            this.pendingFrame = null;

            const ticket = this.routingTicket;

            if (this.state() !== runtime || !ticket) return;

            if (runtime.session.geometry.settleRouting(ticket)) this.sceneRev.update((n) => n + 1);
        };

        this.pendingFrame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : setTimeout(run, 16);
    }

    // ---- scene options ---------------------------------------------------------------------------------------------

    private compose(model: ReturnType<DiagramStore['getSnapshot']>): DiagramSceneOptions {
        const base = this.sceneOptions() as DiagramSceneOptions;
        const measured = this.measured.maps;
        const merged: DiagramSceneOptions = {
            ...base,
            // What the application supplies explicitly takes precedence over what the DOM says.
            measurements: merge(measured.measurements, base.measurements),
            portMeasurements: merge(measured.portMeasurements, base.portMeasurements),
            labelMeasurements: merge(measured.labelMeasurements, base.labelMeasurements)
        };
        const symbols = this.symbolMap();

        return symbols.size ? diagramSymbolSceneOptions(model, symbols, merged) : merged;
    }

    private pushScene(): void {
        const runtime = this.state();

        if (!runtime) return;

        const model = runtime.store.getSnapshot();
        const options = this.compose(model);
        const measured = this.measured.maps;
        const base = this.sceneOptions();
        const last = this.lastScene;
        const shapes = options.shapes ?? null;

        if (last && last.base === base && last.sizes === measured.measurements && last.ports === measured.portMeasurements && last.labels === measured.labelMeasurements && sameShapes(last.shapes, shapes)) return;

        this.lastScene = { base, sizes: measured.measurements, ports: measured.portMeasurements, labels: measured.labelMeasurements, shapes };

        // The session keeps the previews it owns; everything else of the scene is recomputed once.
        runtime.session.configureScene(options);
    }
}

function merge<K, V>(measured: ReadonlyMap<K, V>, supplied: ReadonlyMap<K, V> | undefined): ReadonlyMap<K, V> {
    if (!supplied?.size) return measured;

    return new Map([...measured, ...supplied]);
}

function sameShapes(a: ReadonlyMap<string, DiagramShape> | null, b: ReadonlyMap<string, DiagramShape> | null): boolean {
    if (a === b) return true;

    if (!a || !b || a.size !== b.size) return false;

    for (const [id, shape] of b) if (a.get(id) !== shape) return false;

    return true;
}
