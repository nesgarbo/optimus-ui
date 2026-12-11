import { ChangeDetectionStrategy, Component, DestroyRef, InjectionToken, Injector, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, model, output, signal, untracked, type Signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import type {
    GanttActions,
    GanttColumn,
    GanttCommit,
    GanttContext,
    GanttDateInteractionEvent,
    GanttDiagnostic,
    GanttExecutor,
    GanttExportContext,
    GanttId,
    GanttInstant,
    GanttLinkCreateEvent,
    GanttLinkInteractionEvent,
    GanttModel,
    GanttProjection,
    GanttReadonly,
    GanttReadyEvent,
    GanttResourceInteractionEvent,
    GanttResult,
    GanttSelectionMode,
    GanttSnapshot,
    GanttSourceError,
    GanttStore,
    GanttStoreOptions,
    GanttTaskGestureEvent,
    GanttTaskInteractionEvent,
    GanttTaskRecord,
    GanttTaskRef,
    GanttTaskResizeEvent,
    GanttTaskbarShell,
    GanttText,
    GanttTextOverrides,
    GanttView
} from '@openng/optimus-ui/types/gantt';
import { createGanttStore } from './core/store';
import { createGanttWorkerExecutor } from './core/worker';
import { resolveGanttText } from './core/text';
import { parseInstant } from './core/time';
import { diagnostic, fail, ok } from './core/diagnostics';
import { GanttActionsImpl, type GanttActionsHost, type GanttAuthoring } from './gantt-actions';
import { defaultGanttColumns } from './gantt-columns';
import { newGanttId } from './gantt-commands';
import { GANTT_CONTEXT, GANTT_ROOT, GanttDefinitions, type GanttEditorSession, type GanttRootApi, type GanttRow } from './gantt-context';
import { formatDateTime, validDisplay, type GanttFormatEnv } from './gantt-format';
import { buildRows, projectColumns, taskKey } from './gantt-rows';
import { GanttDiagnostics } from './gantt-diagnostics';
import { GanttEditor } from './gantt-editor';
import { GanttSelectionPicker } from './gantt-selection';
import { GanttStyle } from './style/ganttstyle';

/**
 * Makes the Worker that calculates a managed plan. Provide it (`{ provide: GANTT_WORKER_FACTORY, useValue: () => new Worker(new URL('./gantt.worker', import.meta.url), { type: 'module' }) }`)
 * to move the calculation of `[value]` plans off the main thread; without it a managed Store calculates in process.
 *
 * @group Tokens
 */
export const GANTT_WORKER_FACTORY = new InjectionToken<() => Worker | null>('GANTT_WORKER_FACTORY');

const EMPTY_PROJECTION: GanttProjection = Object.freeze({ columns: [], groupBy: [], search: '', sort: [] }) as GanttProjection;

const EMPTY_MODEL = Object.freeze({
    assignments: [],
    baselines: [],
    calendars: [],
    costs: [],
    customFields: [],
    dependencies: [],
    editRevision: 0,
    editVersion: 1,
    extensions: [],
    externalIds: [],
    id: '',
    levelingDecisions: [],
    name: '',
    projects: [],
    provenance: [],
    rateTables: [],
    resources: [],
    scenarios: [],
    schemaVersion: { major: 1, minor: 0 },
    settingsRevision: 0,
    tasks: [],
    versions: []
}) as unknown as GanttReadonly<GanttModel>;

const EMPTY_SNAPSHOT: GanttReadonly<GanttSnapshot> = Object.freeze({ canRedo: false, canUndo: false, diagnostics: [], dirty: false, model: EMPTY_MODEL, schedule: null, status: 'pending' as const });

/** Resolved overscan: 8 rows, 4 time cells and 2 columns unless the application says otherwise. */
export interface GanttOverscan {
    readonly columns: number;
    readonly rows: number;
    readonly timeCells: number;
}

/**
 * Root of a Gantt: it opens the source (a model it owns through `[value]`, or a Store the application owns through `[store]`), keeps the view state (selection, expansion,
 * projection, view, the editor session) and publishes the context the Grid, the Timeline and the other parts read.
 *
 * @group Components
 */
@Component({
    selector: 'p-gantt-root',
    standalone: true,
    exportAs: 'pGanttRoot',
    imports: [GanttEditor, GanttDiagnostics],
    template: `
        <ng-content />
        @if (!projectedEditor()) {
            <p-gantt-editor />
        }
        @if (showDefaultDiagnostics() && !projectedDiagnostics()) {
            <p-gantt-diagnostics [builtin]="true" />
        }
        <span [class]="cx('announcement')" role="status" aria-live="polite" aria-atomic="true">{{ announcement() }}</span>
        <span [class]="cx('announcement', { settled: true })" role="status" aria-live="polite">
            @if (settledText()) {
                <span>{{ settledText() }}</span>
            }
        </span>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [GanttStyle, { provide: PARENT_INSTANCE, useExisting: GanttRoot }, { provide: GANTT_ROOT, useExisting: GanttRoot }, { provide: GANTT_CONTEXT, useFactory: () => inject(GanttRoot).context }],
    host: {
        '[class]': 'cx("root")',
        '[attr.dir]': 'direction()',
        '[attr.aria-readonly]': 'readOnly() ? "true" : null'
    }
})
export class GanttRoot extends BaseComponent implements GanttRootApi {
    componentName = 'Gantt';

    /** @internal */
    _componentStyle = inject(GanttStyle);

    private readonly destroyRef = inject(DestroyRef);
    private readonly workerFactory = inject(GANTT_WORKER_FACTORY, { optional: true });

    // ---- inputs ---------------------------------------------------------------------------------------------------------------

    /** Enables the row action keys on Grid cells while the Gantt is editable: Insert or Ctrl+Enter (Cmd on a Mac) to insert a task, Delete or Backspace to delete, and Alt+Shift+Right or Left to indent or outdent. It never enables them while `readOnly` is true or authoring is unavailable. Defaults to true. @group Props */
    readonly authoringShortcuts = input(true, { transform: booleanAttribute });
    /** Selected baseline identities, without a count clamp. @group Props */
    readonly baselineIds = input<readonly GanttId[]>([]);
    /** Grid columns. Omit to use defaultGanttColumns, or pass an empty array to hide all columns. @group Props */
    readonly columns = input<readonly GanttColumn[]>(defaultGanttColumns as readonly GanttColumn[]);
    /** Layout direction, independent of project scheduling direction. @group Props */
    readonly direction = input<'ltr' | 'rtl'>('ltr');
    /** Display timezone, defaulting to the selected project's zone. @group Props */
    readonly displayZone = input<string | undefined>(undefined);
    /** Expanded summary references. When omitted, summaries expand when they first appear. @group Props */
    readonly expanded = model<readonly GanttTaskRef[] | undefined>(undefined);
    /** Enables Undo and Redo shortcuts in the Grid, Timeline, and Toolbar. Defaults to true. @group Props */
    readonly historyShortcuts = input(true, { transform: booleanAttribute });
    /** Locale used for display formatting. @group Props */
    readonly locale = input<string>('en-US');
    /** Nonnegative safe overscan counts, defaulting to 8/4/2. @group Props */
    readonly overscan = input<{ columns?: number; rows?: number; timeCells?: number }>({});
    /** Existing project to display from the complete model. @group Props */
    readonly projectId = input.required<GanttId>();
    /** Runtime projection, independent of authored scheduling data. @group Props */
    readonly projection = model<GanttProjection>(EMPTY_PROJECTION);
    /** Disables authoring while preserving navigation. Defaults to false. @group Props */
    readonly readOnly = input(false, { transform: booleanAttribute });
    /** Explicit-offset RFC 3339 instant for the timeline marker. Null, undefined and invalid values use the browser clock after render. @group Props */
    readonly referenceInstant = input<GanttInstant | null | undefined>(undefined);
    /** Positive finite row height in pixels or a task-specific resolver. @group Props */
    readonly rowHeight = input<number | ((task: GanttReadonly<GanttTaskRecord>) => number)>(36);
    /** Independent view selection, with no authored transaction. @group Props */
    readonly selection = model<readonly GanttTaskRef[]>([]);
    /** Which Grid and Timeline gestures may change the selection. It doesn't restrict `selection` or `actions.select()`. Defaults to `'single'`. @group Props */
    readonly selectionMode = input<GanttSelectionMode>('single');
    /** Render persistent default diagnostics unless a diagnostics part is projected. @group Props */
    readonly showDefaultDiagnostics = input(true, { transform: booleanAttribute });
    /** Application-provided live store, which remains application-owned. @group Props */
    readonly store = input<GanttStore | undefined>(undefined);
    /** Default paint for matching taskbar templates. Unmatched bars retain native paint and labels. @group Props */
    readonly taskbarShell = input<GanttTaskbarShell, GanttTaskbarShell | undefined>('default', { transform: (value) => value ?? 'default' });
    /** Runtime text and formatter overrides, independent of saved model data. @group Props */
    readonly text = input<GanttTextOverrides>({});
    /** Chronology shown along the timeline. @group Props */
    readonly timeDirection = input<'forward' | 'reverse'>('forward');
    /** Uses a Worker when an eligible managed value opens. Defaults to true. @group Props */
    readonly useWorker = input(true, { transform: booleanAttribute });
    /** Full canonical model. Exactly one of value or store is required. @group Props */
    readonly value = input<GanttReadonly<GanttModel> | undefined>(undefined);
    /** Current root view, controlled through viewChange when bound. @group Props */
    readonly view = model<GanttView>('tasks');
    /** Independent rendering axes; omitted axes default to true. @group Props */
    readonly virtualization = input<{ columns?: boolean; rows?: boolean; time?: boolean }>({});

    // ---- outputs --------------------------------------------------------------------------------------------------------------

    /** Scoped authored and scheduled changes from the Store for one accepted transaction, including Undo and Redo. @group Emits */
    readonly commit = output<GanttReadonly<GanttCommit>>();
    /** Empty timeline activation. @group Emits */
    readonly dateClick = output<GanttDateInteractionEvent>();
    /** Empty timeline double-click. @group Emits */
    readonly dateDblclick = output<GanttDateInteractionEvent>();
    /** Existing dependency activation. @group Emits */
    readonly linkClick = output<GanttLinkInteractionEvent>();
    /** Synchronous candidate dependency veto before its default transaction. @group Emits */
    readonly linkCreate = output<GanttLinkCreateEvent>();
    /** Existing dependency double-click. @group Emits */
    readonly linkDblclick = output<GanttLinkInteractionEvent>();
    /** Invalid presentation settings or unavailable actions. @group Emits */
    readonly operationError = output<readonly GanttDiagnostic[]>();
    /** A complete current schedule is usable. @group Emits */
    readonly ready = output<GanttReadyEvent>();
    /** Activation from an optional resource view. @group Emits */
    readonly resourceClick = output<GanttResourceInteractionEvent>();
    /** Rejected source transitions preserve the previous valid plan. @group Emits */
    readonly sourceError = output<GanttSourceError>();
    /** Task activation notification. @group Emits */
    readonly taskClick = output<GanttTaskInteractionEvent>();
    /** Task double-click notification. @group Emits */
    readonly taskDblclick = output<GanttTaskInteractionEvent>();
    /** Updated task drag preview. @group Emits */
    readonly taskDrag = output<GanttTaskGestureEvent>();
    /** Start of a task drag preview. @group Emits */
    readonly taskDragStart = output<GanttTaskGestureEvent>();
    /** End of a task drag, including cancellation. @group Emits */
    readonly taskDragStop = output<GanttTaskGestureEvent>();
    /** Task pointer entry notification. @group Emits */
    readonly taskMouseenter = output<GanttTaskInteractionEvent>();
    /** Task pointer exit notification. @group Emits */
    readonly taskMouseleave = output<GanttTaskInteractionEvent>();
    /** Updated task resize preview. @group Emits */
    readonly taskResize = output<GanttTaskResizeEvent>();
    /** Start of a task resize preview. @group Emits */
    readonly taskResizeStart = output<GanttTaskResizeEvent>();
    /** End of a task resize, including cancellation. @group Emits */
    readonly taskResizeStop = output<GanttTaskResizeEvent>();

    // ---- source ---------------------------------------------------------------------------------------------------------------

    /** An editor or a diagnostics part the application projected: the root then renders no default one. */
    protected readonly projectedEditor = contentChild(GanttEditor);
    protected readonly projectedDiagnostics = contentChild(GanttDiagnostics);

    private readonly storeState = signal<GanttStore | null>(null);
    private readonly snapshotState = signal<GanttReadonly<GanttSnapshot>>(EMPTY_SNAPSHOT);
    /** The Store, a managed one the root created or the application's. @internal */
    readonly currentStore: Signal<GanttStore | null> = this.storeState.asReadonly();

    private owned: { store: GanttStore; worker: Worker | null; executor: GanttExecutor | null } | null = null;
    private attached: { store: GanttStore; off: () => void } | null = null;
    private lastValue: GanttReadonly<GanttModel> | undefined;
    private lastStoreInput: GanttStore | undefined;
    private lastProject: string | undefined;
    private lastReadyId: string | null = null;
    private commitListeners = new Set<(transactionId: string) => void>();
    private calculation: AbortController | null = null;

    // ---- display settings -----------------------------------------------------------------------------------------------------

    private readonly textState = signal<Readonly<GanttText>>(resolveGanttText());
    private readonly localeState = signal('en-US');
    private readonly zoneState = signal<string | null>(null);

    /** Resolved interface text: the `text` overrides over English. */
    readonly resolvedText: Signal<Readonly<GanttText>> = this.textState.asReadonly();
    /** The accepted snapshot (an empty one while there is no source). */
    readonly snapshotSignal: Signal<GanttReadonly<GanttSnapshot>> = this.snapshotState.asReadonly();

    private readonly zone = computed(() => {
        const explicit = this.zoneState();
        if (explicit) return explicit;
        const project = this.snapshotState().model.projects.find((item) => item.id === this.projectId());
        return project?.zone && validDisplay(this.localeState(), project.zone) ? project.zone : 'UTC';
    });

    /** The resolved overscan (rows, time cells, columns). @internal */
    readonly overscanResolved = computed<GanttOverscan>(() => {
        const own = this.overscan();
        const pick = (value: number | undefined, fallback: number) => (Number.isSafeInteger(value) && (value as number) >= 0 ? (value as number) : fallback);
        return { columns: pick(own.columns, 2), rows: pick(own.rows, 8), timeCells: pick(own.timeCells, 4) };
    });

    /** The resolved virtualization axes (all on unless turned off). @internal */
    readonly virtualizationResolved = computed(() => {
        const own = this.virtualization();
        return { columns: own.columns !== false, rows: own.rows !== false, time: own.time !== false };
    });

    // ---- view state -----------------------------------------------------------------------------------------------------------

    private readonly editorState = signal<GanttTaskRef | null>(null);
    private editorReturn: HTMLElement | null = null;
    private readonly announcementState = signal('');
    private readonly settledState = signal('');
    protected readonly announcement = this.announcementState.asReadonly();
    protected readonly settledText = this.settledState.asReadonly();
    private readonly revealState = signal<{ nonce: number; ref: GanttTaskRef } | null>(null);
    private revealNonce = 0;
    private readonly focusState = signal<{ nonce: number; ref: GanttTaskRef } | null>(null);
    private readonly nowState = signal<number | null>(null);

    /** The last request to scroll a task into view (`actions.reveal`, a new row); the Grid and the Timeline watch it. @internal */
    readonly revealRequest = this.revealState.asReadonly();
    /** The last request to move focus to a task (the Grid cell or the bar that held it). @internal */
    readonly focusRequest = this.focusState.asReadonly();
    /** The reference instant of the today marker: the `referenceInstant` input, or the browser clock after the first render. @internal */
    readonly referenceMs = computed(() => {
        const explicit = this.referenceInstant();
        if (explicit !== null && explicit !== undefined) {
            const parsed = parseInstant(explicit);
            if (parsed !== null) return parsed;
        }
        return this.nowState();
    });

    /** What the formatters need: the locale, the text and the zone. @internal */
    readonly formatEnv = computed<GanttFormatEnv>(() => ({ locale: this.localeState(), text: this.textState(), zone: this.zone() }));

    /** The columns as configured, before the projection. @internal */
    readonly configuredColumns = computed<readonly GanttColumn[]>(() => this.columns() ?? (defaultGanttColumns as readonly GanttColumn[]));
    /** The columns of the Grid: the configured columns with the projection laid over them. @internal */
    readonly displayColumns = computed<readonly GanttColumn[]>(() => projectColumns(this.configuredColumns(), this.projection()));

    private readonly expandedKeys = computed<ReadonlySet<string> | undefined>(() => {
        const list = this.expanded();
        return list === undefined ? undefined : new Set(list.map(taskKey));
    });

    private readonly rowState = computed(() =>
        buildRows({
            columns: this.configuredColumns(),
            env: { locale: this.localeState(), text: this.textState(), zone: this.zone() },
            expanded: this.expandedKeys(),
            model: this.snapshotState().model,
            projectId: this.projectId(),
            projection: this.projection(),
            rowHeight: this.rowHeight(),
            schedule: this.snapshotState().schedule
        })
    );

    readonly rows: Signal<readonly GanttRow[]> = computed(() => this.rowState().rows);
    /** The total height of the rows in px. @internal */
    readonly rowsHeight = computed(() => this.rowState().height);
    /** Every task of the row list by key. @internal */
    readonly visibleKeys = computed(() => this.rowState().visibleKeys);

    // ---- the public API -------------------------------------------------------------------------------------------------------

    private readonly actionsImpl: GanttActionsImpl = new GanttActionsImpl(this.actionsHost());
    /** The actions of this root's session. */
    readonly actions: GanttActions = this.actionsImpl;
    /** The authoring helpers (insert, indent, outdent, delete, duplicate). */
    readonly authoring: GanttAuthoring = this.actionsImpl;

    /** The selection gestures. */
    readonly picker = new GanttSelectionPicker({
        mode: () => this.selectionMode(),
        rows: () => this.rows(),
        selection: () => this.selection(),
        set: (tasks) => this.selection.set(tasks)
    });

    /** The pane that last held focus: the one that takes focus back when the root asks to focus a task. @internal */
    focusPane: 'grid' | 'timeline' = 'grid';

    /** The keys of the selected tasks. @internal */
    readonly selectedKeys = computed<ReadonlySet<string>>(() => new Set(this.selection().map(taskKey)));

    readonly defs = new GanttDefinitions();
    readonly editor: GanttEditorSession = {
        close: () => this.closeEditorSession(),
        open: (task) => this.openEditorSession(task),
        task: this.editorState.asReadonly()
    };

    /** The unique prefix of the DOM ids of this root. */
    readonly uid = `gantt-link-${newGanttId()}`;

    /** The public reactive state of the root (what `GANTT_CONTEXT` injects). */
    readonly context: GanttContext = {
        actions: this.actions,
        displayZone: this.zone,
        locale: this.localeState.asReadonly(),
        projection: this.projection,
        selection: this.selection,
        snapshot: this.snapshotState.asReadonly(),
        store: computed(() => this.storeState() as GanttStore),
        text: this.textState.asReadonly(),
        view: this.view
    };

    // GanttRootApi: the parts read these through the interface; the signals above hold the state.
    get hostElement(): HTMLElement {
        return this.el.nativeElement as HTMLElement;
    }

    constructor() {
        super();
        // The inputs are validated and applied in effects: an invalid value keeps the last valid one and is reported.
        effect(() => this.applyText(this.text()));
        effect(() => this.applyLocale(this.locale(), this.displayZone()));
        effect(() => this.reconcileSource(this.value(), this.store(), this.projectId(), this.useWorker()));
        effect(() => this.checkInputs());
        effect(() => {
            const snapshot = this.snapshotState();
            const project = this.projectId();
            untracked(() => {
                if (snapshot !== EMPTY_SNAPSHOT && !snapshot.model.projects.some((item) => item.id === project) && snapshot.model.projects.length > 0) this.reportSource('project', 'invalid-project', this.textState().invalidProject);
            });
        });
        afterNextRender(() => this.nowState.set(Date.now()));
        this.destroyRef.onDestroy(() => this.teardown());
    }

    override ngOnInit(): void {
        super.ngOnInit();
        // The source of the first render is opened before it (also on the server): the effects above would run after the parts first read it.
        this.applyText(this.text());
        this.applyLocale(this.locale(), this.displayZone());
        this.reconcileSource(this.value(), this.store(), this.projectId(), this.useWorker());
    }

    // ---- GanttRootHandle ------------------------------------------------------------------------------------------------------

    /** The mounted root element. */
    get root(): HTMLElement | null {
        return this.hostElement ?? null;
    }

    /** Resolves actions for the current view session. */
    getActions(): GanttActions {
        return this.actions;
    }

    /** Returns the cached immutable snapshot of the accepted source. */
    getSnapshot(): GanttReadonly<GanttSnapshot> {
        return this.snapshotState();
    }

    /** Resolves the currently accepted source. */
    getStore(): GanttStore {
        const store = this.storeState();
        if (!store) throw new Error(this.textState().invalidStore);
        return store;
    }

    /** The snapshot of the root as an API member. */
    snapshot(): GanttReadonly<GanttSnapshot> {
        return this.snapshotState();
    }

    // ---- GanttRootApi ---------------------------------------------------------------------------------------------------------

    override cx(key: string, params: Record<string, unknown> = {}): string | undefined {
        return super.cx(key, params);
    }

    announce(message: string): void {
        // A repeated message must be read again: toggle a trailing no-break space.
        this.announcementState.update((previous) => (previous === message ? `${message} ` : message));
    }

    private readonly operationState = signal<readonly GanttDiagnostic[]>([]);
    /** The diagnostics reported through `operationError` since the last accepted commit (the latest 50): what the Conflict UI and the diagnostics part can show. */
    readonly operationDiagnostics: Signal<readonly GanttDiagnostic[]> = this.operationState.asReadonly();

    report(diagnostics: readonly GanttDiagnostic[]): void {
        if (diagnostics.length === 0) return;
        this.operationState.update((previous) => [...previous, ...diagnostics].slice(-50));
        this.operationError.emit(diagnostics);
    }

    emitResourceClick(event: GanttResourceInteractionEvent): void {
        this.resourceClick.emit(event);
    }

    focusTask(task: GanttTaskRef): void {
        this.focusState.set({ nonce: ++this.revealNonce, ref: task });
    }

    // ---- editor session -------------------------------------------------------------------------------------------------------

    private openEditorSession(task: GanttTaskRef): void {
        if (typeof document !== 'undefined') this.editorReturn = (document.activeElement as HTMLElement | null) ?? null;
        this.editorState.set(task);
    }

    private closeEditorSession(): void {
        if (this.editorState() === null) return;
        const task = this.editorState();
        this.editorState.set(null);
        const target = this.editorReturn;
        this.editorReturn = null;
        if (target && typeof target.focus === 'function' && this.hostElement.contains(target) === false && !target.isConnected) {
            if (task) this.focusTask(task);
            return;
        }
        if (target && target.isConnected) target.focus();
        else if (task) this.focusTask(task);
    }

    // ---- text, locale, zone ---------------------------------------------------------------------------------------------------

    private applyText(overrides: GanttTextOverrides): void {
        try {
            this.textState.set(resolveGanttText(overrides));
        } catch (error) {
            this.report([diagnostic('invalid-text', this.textState().formatInvalidText(error instanceof Error ? error.message : undefined), { category: 'format', severity: 'warning' })]);
        }
    }

    private applyLocale(locale: string, zone: string | undefined): void {
        const nextLocale = locale ?? 'en-US';
        const nextZone = zone ?? null;
        if (validDisplay(nextLocale, nextZone ?? 'UTC')) {
            this.localeState.set(nextLocale);
            this.zoneState.set(nextZone);
            return;
        }
        this.report([diagnostic('invalid-display-format', this.textState().invalidDisplayFormat, { category: 'format', severity: 'warning' })]);
    }

    private reported = new Set<string>();

    /** Reports an invalid input once while it stays invalid. */
    private checkInputs(): void {
        const text = this.textState();
        const problems: [string, string][] = [];
        const overscan = this.overscan();
        for (const key of ['columns', 'rows', 'timeCells'] as const) {
            const value = overscan[key];
            if (value !== undefined && !(Number.isSafeInteger(value) && value >= 0)) problems.push(['overscan', text.invalidOverscan]);
        }
        const direction = this.direction();
        if (direction !== 'ltr' && direction !== 'rtl') problems.push(['direction', text.invalidDirection]);
        const view = this.view();
        if (view !== 'tasks' && view !== 'resources' && view !== 'assignments') problems.push(['view', text.invalidView]);
        const fresh = new Set(problems.map(([code]) => code));
        const toReport = problems.filter(([code]) => !this.reported.has(code));
        this.reported = fresh;
        if (toReport.length > 0) untracked(() => this.report(toReport.map(([code, message]) => diagnostic(`invalid-${code}`, message, { category: 'format', severity: 'warning' }))));
    }

    // ---- source ---------------------------------------------------------------------------------------------------------------

    private reportSource(attempted: GanttSourceError['attempted'], code: string, message: string, diagnostics?: readonly GanttDiagnostic[]): void {
        this.sourceError.emit({ attempted, code, diagnostics: diagnostics ?? [diagnostic(code, message, { category: 'capability' })] });
    }

    private reconcileSource(value: GanttReadonly<GanttModel> | undefined, store: GanttStore | undefined, projectId: string, useWorker: boolean): void {
        untracked(() => {
            const changed = value !== this.lastValue || store !== this.lastStoreInput || projectId !== this.lastProject;
            if (!changed) return;
            this.lastValue = value;
            this.lastStoreInput = store;
            this.lastProject = projectId;
            if ((value === undefined) === (store === undefined)) {
                // Neither or both: keep the last valid source.
                if (value !== undefined || this.storeState() !== null) this.reportSource('combination', 'exclusive-source', this.textState().exclusiveSource);
                else if (value === undefined && store === undefined && this.attached === null) this.reportSource('combination', 'source-required', this.textState().exclusiveSource);
                return;
            }
            if (store) {
                const snapshot = store.getSnapshot();
                if (snapshot.model.projects.length > 0 && !snapshot.model.projects.some((item) => item.id === projectId)) {
                    this.reportSource('project', 'invalid-project', this.textState().invalidProject);
                    return;
                }
                this.releaseOwned();
                this.attach(store);
                return;
            }
            const model = value as GanttReadonly<GanttModel>;
            if (!model.projects.some((item) => item.id === projectId)) {
                this.reportSource('project', 'invalid-project', this.textState().invalidProject);
                return;
            }
            const executor = this.openExecutor(useWorker);
            const options: GanttStoreOptions = { calculation: { kind: 'project', projectId }, mode: 'managed' };
            if (executor.executor) options.executor = executor.executor;
            const created = createGanttStore(model, options);
            if (!created.ok) {
                executor.release();
                this.reportSource('value', 'invalid-model', this.textState().invalidStore, created.diagnostics);
                return;
            }
            this.releaseOwned();
            this.owned = { executor: executor.executor, store: created.value, worker: executor.worker };
            this.attach(created.value);
        });
    }

    private openExecutor(useWorker: boolean): { executor: GanttExecutor | null; release: () => void; worker: Worker | null } {
        const none = { executor: null, release: () => undefined, worker: null };
        if (!useWorker || !this.workerFactory || !isPlatformBrowser(this.platformId) || typeof Worker === 'undefined') return none;
        try {
            const worker = this.workerFactory();
            if (!worker) return none;
            const executor = createGanttWorkerExecutor({ worker });
            return {
                executor,
                release: () => {
                    executor.dispose();
                    worker.terminate();
                },
                worker
            };
        } catch {
            return none;
        }
    }

    private releaseOwned(): void {
        this.detach();
        const owned = this.owned;
        if (!owned) return;
        this.owned = null;
        owned.store.dispose();
        owned.executor?.dispose();
        owned.worker?.terminate();
    }

    private detach(): void {
        this.calculation?.abort();
        this.calculation = null;
        this.attached?.off();
        this.attached = null;
    }

    /** Starts following a store: its publications update the snapshot, its commits the `commit` output and the live region. */
    private attach(store: GanttStore): void {
        this.detach();
        const offPublication = store.subscribe(() => this.publish(store));
        const offCommits = store.subscribeCommits((commit) => {
            this.operationState.set([]);
            this.commit.emit(commit);
            for (const listener of [...this.commitListeners]) listener(commit.transaction.id);
            this.settledState.set(this.textState().formatPlanUpdated(String(store.getVersionContext().editRevision)));
        });
        this.attached = {
            off: () => {
                offPublication();
                offCommits();
            },
            store
        };
        this.storeState.set(store);
        this.lastReadyId = null;
        this.publish(store);
        const snapshot = store.getSnapshot();
        if (snapshot.status === 'pending' && snapshot.schedule === null) {
            const controller = new AbortController();
            this.calculation = controller;
            void store.calculate({ signal: controller.signal }).then(() => this.publish(store));
        }
    }

    private publish(store: GanttStore): void {
        if (this.attached?.store !== store) return;
        const snapshot = store.getSnapshot();
        this.snapshotState.set(snapshot);
        if (snapshot.status === 'ready' && snapshot.schedule && snapshot.schedule.context) {
            const id = JSON.stringify(snapshot.schedule.context);
            if (id !== this.lastReadyId) {
                this.lastReadyId = id;
                this.ready.emit({ context: snapshot.schedule.context, status: 'ready' });
            }
        }
    }

    private teardown(): void {
        this.releaseOwned();
        this.commitListeners.clear();
    }

    // ---- the host of the actions ----------------------------------------------------------------------------------------------

    private actionsHost(): GanttActionsHost {
        return {
            announce: (message) => this.announce(message),
            closeEditor: () => this.closeEditorSession(),
            columns: () => this.configuredColumns(),
            emitLinkCreate: (event) => this.linkCreate.emit(event),
            exportContext: () => this.captureExportContext(),
            expandedKeys: () => this.expandedKeys(),
            locale: () => this.localeState(),
            openEditor: (task) => this.openEditorSession(task),
            projectId: () => this.projectId(),
            projection: () => this.projection(),
            readOnly: () => this.readOnly(),
            report: (diagnostics) => this.report(diagnostics),
            revealTask: (task) => {
                this.revealState.set({ nonce: ++this.revealNonce, ref: task });
                this.focusTask(task);
            },
            rows: () => this.rows(),
            selection: () => this.selection(),
            setExpanded: (tasks) => this.expanded.set(tasks),
            setProjection: (value) => this.projection.set(value),
            setSelection: (tasks) => this.selection.set(tasks),
            setView: (view) => this.view.set(view),
            snapshot: () => this.snapshotState(),
            store: () => this.storeState(),
            subscribeCommits: (listener) => {
                this.commitListeners.add(listener);
                return () => this.commitListeners.delete(listener);
            },
            text: () => this.textState(),
            view: () => this.view(),
            visible: () => this.visibleKeys()
        };
    }

    /** The export context: the accepted data and the bindings. The measured viewport is filled in by the Grid and the Timeline when they are mounted. */
    private captureExportContext(): GanttResult<GanttReadonly<GanttExportContext>> {
        if (!this.storeState()) return fail('invalid', [diagnostic('store-unavailable', this.textState().invalidStore, { category: 'capability' })]);
        const defs = this.defs;
        const bindings: GanttExportContext['bindings'] = {
            cells: defs
                .list('cell')()
                .map((item) => ({ columnId: item.key() ?? '', representationId: (item as { exportRepresentationId?: () => string | undefined }).exportRepresentationId?.() ?? null })),
            headers: defs
                .list('header')()
                .map((item) => item.key() as 'grid' | 'timeline'),
            resources: defs
                .list('resource')()
                .map((item) => ({ kind: (item.key() ?? 'work') as 'work', representationId: (item as { exportRepresentationId?: () => string | undefined }).exportRepresentationId?.() ?? null })),
            taskbars: defs
                .list('taskbar')()
                .map((item) => ({ kind: (item.key() ?? 'task') as 'task', representationId: (item as { exportRepresentationId?: () => string | undefined }).exportRepresentationId?.() ?? null }))
        };
        return ok({
            bindings,
            columns: this.displayColumns(),
            configuredColumns: this.configuredColumns(),
            projection: this.projection(),
            selection: this.selection(),
            snapshot: this.snapshotState(),
            viewport: null
        } as GanttReadonly<GanttExportContext>);
    }

    // ---- selection, expansion (used by the Grid and the Timeline) --------------------------------------------------------------

    /** The refs of every summary of the row list that can open, to materialize the default "all open" state before the first toggle. @internal */
    allOpenRefs(): GanttTaskRef[] {
        const project = this.projectId();
        return this.snapshotState()
            .model.tasks.filter((task) => task.projectId === project)
            .map((task) => ({ projectId: project, taskId: task.id }));
    }

    /** Opens or closes a summary row. @internal */
    toggleRow(row: GanttRow, open?: boolean): void {
        if (row.expanded === undefined) return;
        const next = open ?? !row.expanded;
        const keys = this.expandedKeys();
        const base: GanttTaskRef[] = keys === undefined ? this.allOpenRefs() : [...(this.expanded() ?? [])];
        const key = taskKey(row.ref);
        const without = base.filter((ref) => taskKey(ref) !== key);
        this.expanded.set(next ? [...without, row.ref] : without);
    }

    /** Opens or closes every summary. @internal */
    setAllExpanded(open: boolean): void {
        this.expanded.set(open ? this.allOpenRefs() : []);
    }

    /** A date and time in the display zone and locale (`Nov 16, 2026, 12:00 PM`). @internal */
    dateTime(ms: number): string {
        return formatDateTime(ms, this.formatEnv());
    }

    /** The payload of a task notification (`taskClick`, `taskMouseenter`, ...). @internal */
    taskEvent(row: GanttRow, el: HTMLElement | null, jsEvent: GanttTaskInteractionEvent['jsEvent']): GanttTaskInteractionEvent {
        return { el, jsEvent, ref: row.ref, schedule: row.schedule, task: row.task, view: this.view() } as GanttTaskInteractionEvent;
    }

    /** Whether authoring keys may act: the plan is editable and a source is loaded. @internal */
    get canAuthor(): boolean {
        return !this.readOnly() && this.storeState() !== null;
    }

    /** Whether a gesture may change the selection. @internal */
    get mayChangeSelection(): boolean {
        return this.selectionMode() !== 'none';
    }
}

/**
 * Creates a Store for the injection scope: managed, validated, disposed with the scope. Throws when the model or the options are invalid.
 *
 * @group Functions
 */
export function injectGanttStore(model: GanttReadonly<GanttModel>, options: Omit<GanttStoreOptions, 'mode'> & { mode?: 'managed' }): GanttStore {
    const destroyRef = inject(DestroyRef);
    const created = createGanttStore(model, { ...options, mode: 'managed' });
    if (!created.ok) throw new Error(created.diagnostics.map((item) => item.message).join('\n'));
    const store = created.value;
    destroyRef.onDestroy(() => store.dispose());
    return store;
}

/** Keeps `Injector` referenced for the parts that resolve the root lazily. */
export type GanttRootInjector = Injector;
