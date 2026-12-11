/* Generated from the reference API contract. Edit by hand after generation. */
import type { InjectionToken, InputSignal, InputSignalWithTransform, ModelSignal, OutputEmitterRef, Signal, SimpleChanges, TemplateRef, WritableSignal } from '@angular/core';

/**
 * Captures selected tasks and their subtrees without browser access, calculation or mutation. Text formulas are escaped.
 */
export declare const captureGanttClipboard: (snapshot: GanttReadonly<GanttSnapshot>, selection: readonly GanttTaskRef[]) => GanttResult<GanttClipboard>;

/**
 * Copies and validates convenience input into a complete schema 1.0 document.
 * Omitted IDs and defaults are materialized once. Explicit values are never replaced.
 * An optional task input field set to undefined is treated as omitted.
 * Durations and effort normalize exactly to decimal-string seconds without scheduling.
 */
export declare const createGanttModel: (input: GanttModelInput) => GanttResult<GanttModel>;

/**
 * Creates one inert, validated store authority without starting calculation or external work.
 * Managed stores commit feasible candidates; controlled stores await exact host acknowledgement.
 * Snapshots are cached and deeply immutable. Caller-supplied executors remain caller-owned.
 */
export declare const createGanttStore: (input: GanttReadonly<GanttModel>, inputOptions: GanttStoreOptions) => GanttResult<GanttStore>;

/**
 * Adapts an application-owned Worker to the versioned Gantt calculation message protocol.
 * The host owns its worker URL, CSP and termination. Disposal cancels this adapter's
 * requests and detaches its listeners without terminating the supplied Worker.
 */
export declare const createGanttWorkerExecutor: (options: { worker: Worker }) => GanttExecutor;

/**
 * Frozen default grid columns and value descriptors. Reuse entries when adding or reordering columns to keep automatic header translation. Copies use their own literal headers.
 */
export type defaultGanttColumns = readonly GanttReadonly<GanttColumn>[];

/**
 * Loads supported native JSON atomically, retaining typed readiness data and exact quantities.
 */
export declare const deserializeGanttModel: (text: string, options?: Partial<Limits>) => GanttResult<GanttModel>;

/**
 * Converts a canonical or named duration or work quantity to a display unit with exact decimal math. Throws Error for an invalid quantity or option, like resolveGanttText.
 */
export declare const displayGanttQuantity: (quantity: GanttReadonly<GanttDuration | GanttWork>, options?: Pick<GanttQuantityFormatOptions, 'unit' | 'settings' | 'maximumFractionDigits'>) => GanttQuantityDisplay;

/**
 * Produces portable SVG, browser raster or first-party searchable PDF bytes from the same captured scene and page contract as preflight. No automatic download, platform font lookup or network request occurs.
 */
export declare const exportGantt: (snapshot: GanttReadonly<GanttSnapshot>, options: GanttExportOptions, source?: GanttReadonly<GanttExportContext>) => Promise<GanttResult<GanttArtifact>>;

/**
 * Writes the selected native table as UTF-8 comma-separated machine values with CRLF and standard quoting. Formula-like text escapes by default; numeric negatives remain numeric.
 */
export declare const exportGanttCsv: (snapshot: GanttReadonly<GanttSnapshot>, options: GanttCsvExportOptions) => Promise<GanttResult<GanttArtifact>>;

/**
 * Captures one accepted revision and writes the published field profile after explicit loss acceptance. No automatic download or desktop-fidelity claim.
 */
export declare const exportGanttMspdi: (snapshot: GanttReadonly<GanttSnapshot>, options: GanttMspdiExportOptions) => Promise<GanttResult<GanttArtifact>>;

/**
 * Exports all 21 data sheets from one detached accepted revision, with canonical JSON cells and explicit native-only losses. Does not download.
 */
export declare const exportGanttXlsx: (snapshot: GanttReadonly<GanttSnapshot>, options?: GanttXlsxExportOptions) => Promise<GanttResult<GanttArtifact>>;

/**
 * Formats a duration or work quantity as display text: text.formatTaskDuration(localizedNumber, unit).
 */
export declare const formatGanttQuantity: (quantity: GanttReadonly<GanttDuration | GanttWork>, options?: GanttQuantityFormatOptions) => string;

/**
 * Resolves a wall time in `zone` to an instant. Without `choice`, a gap or an overlap fails with a choose-civil-time recovery.
 */
export declare const fromGanttCivilTime: (civil: GanttCivilTime, zone: GanttZone, choice?: GanttCivilChoice) => GanttResult<GanttInstant>;

/**
 * Nearest custom cell context.
 */
export declare const GANTT_CELL_CONTEXT: InjectionToken<GanttCellContext>;

/**
 * Nearest root context; injection outside a root throws.
 */
export declare const GANTT_CONTEXT: InjectionToken<GanttContext>;

/**
 * Nearest diagnostics context.
 */
export declare const GANTT_DIAGNOSTICS_CONTEXT: InjectionToken<GanttDiagnosticsContext>;

/**
 * Nearest editor context.
 */
export declare const GANTT_EDITOR_CONTEXT: InjectionToken<GanttEditorContext>;

/**
 * Nearest custom header context.
 */
export declare const GANTT_HEADER_CONTEXT: InjectionToken<GanttHeaderContext>;

/**
 * Nearest resource definition context.
 */
export declare const GANTT_RESOURCE_CONTEXT: InjectionToken<GanttResourceContext>;

/**
 * Nearest custom taskbar context.
 */
export declare const GANTT_TASKBAR_CONTEXT: InjectionToken<GanttTaskbarContext>;

/**
 * Nearest custom tooltip context.
 */
export declare const GANTT_TOOLTIP_CONTEXT: InjectionToken<GanttTooltipContext>;

/**
 * Resolves a civil time that occurs twice (overlap) or not at all (gap). An offset is ±HH:mm.
 */
export type GanttCivilChoice = { occurrence: 'earlier' | 'later' } | { offset: string };

/**
 * Wall-clock date and time without an offset: YYYY-MM-DDTHH:mm[:ss[.SSS]].
 */
export type GanttCivilTime = string;

/**
 * Authored collection keys supported by the frozen edit-version-1 command protocol.
 */
export type GanttCollection = keyof GanttCollections;

/**
 * Scheduling constraint kind of a task.
 */
export type GanttConstraintKind = GanttTaskRecord['constraint']['kind'];

/**
 * Machine-readable UTF-8 CSV columns, with CRLF records and default formula escaping. No download is started.
 */
export interface GanttCsvExportOptions extends Omit<GanttCsvImportOptions, 'formulaPolicy'> {
    acceptedLossIds?: readonly string[];
    columns: readonly GanttCsvColumn[];
    deadlineMs?: number;
    delimiter?: string;
    formulaPolicy?: 'escape' | 'reject' | 'raw';
    maxDepth?: number;
    maxExtensionBytes?: number;
    maxRecords?: number;
    maxSourceBytes?: number;
    onProgress?: (progress: { completed: number; stage: string; total?: number }) => void;
    signal?: AbortSignal;
    table: GanttCsvTable;
}

/**
 * Native table selected explicitly for a CSV operation. CSV does not imply a complete-document export.
 */
export type GanttCsvTable = 'projects' | 'tasks' | 'dependencies' | 'calendars' | 'resources' | 'assignments' | 'baselines' | 'rateTables' | 'costs' | 'externalIds';

/**
 * Gregorian civil date in YYYY-MM-DD form, independent of an instant offset.
 */
export type GanttDate = string;

/**
 * Exact base-10 decimal string with at most 30 significant and 9 fractional digits.
 */
export type GanttDecimal = string;

/**
 * A form field that diagnostics can point at.
 */
export type GanttFormField =
    | 'task'
    | 'name'
    | 'kind'
    | 'dates'
    | 'start'
    | 'finish'
    | 'deadline'
    | 'constraint'
    | 'duration'
    | 'work'
    | 'physical'
    | 'remainingDuration'
    | 'remainingWork'
    | 'actualWork'
    | 'actual'
    | 'splits'
    | 'calendar'
    | 'units'
    | 'capacity'
    | 'lag'
    | 'dependency';

/**
 * Stable, case-sensitive identity: 1–256 Unicode code points without control characters.
 */
export type GanttId = string;

/**
 * RFC 3339 instant with explicit offset and at most milliseconds; native save uses UTC Z.
 */
export type GanttInstant = string;

/**
 * Inert finite JSON data. Executable values, accessors and custom prototypes are rejected.
 */
export type GanttJson = null | boolean | number | string | readonly GanttJson[] | { readonly [key: string]: GanttJson };

/**
 * Complete schema 1.0 document. All collections are required; calculations and view state are separate.
 */
export interface GanttModel extends GanttAuthoredState {
    assignments: ReadonlyArray<GanttAssignmentRecord>;
    baselines: ReadonlyArray<GanttBaselineRecord>;
    calendars: ReadonlyArray<GanttCalendarRecord>;
    costs: ReadonlyArray<GanttCostRecord>;
    currency?: GanttCurrencyPolicy;
    customFields: ReadonlyArray<GanttCustomField>;
    dependencies: ReadonlyArray<GanttDependencyRecord>;
    editRevision: number;
    editVersion: 1;
    extensions: ReadonlyArray<GanttExtensionRecord>;
    externalIds: ReadonlyArray<GanttExternalId>;
    id: GanttId;
    levelingDecisions: ReadonlyArray<GanttLevelingDecision>;
    name: string;
    projects: ReadonlyArray<GanttProjectRecord>;
    provenance: readonly GanttProvenance[];
    rateTables: ReadonlyArray<GanttRateTable>;
    resources: ReadonlyArray<GanttResourceRecord>;
    scenarios: readonly GanttScenarioRecord[];
    schemaVersion: { major: 1; minor: number };
    settingsRevision: number;
    tasks: ReadonlyArray<GanttTaskRecord>;
    versions: readonly GanttVersionRecord[];
}

/**
 * Numbered baseline mapping and explicit nonexact export acceptance. Slots are integers 0 through 10.
 */
export interface GanttMspdiExportOptions extends Omit<GanttMspdiImportOptions, 'target'> {
    acceptedLossIds?: readonly string[];
    baselineSlots: readonly { baselineId: GanttId; slot: number }[];
    datePolicy: 'project-local';
    deadlineMs?: number;
    fields?: ReadonlyArray<GanttMspdiFieldMap>;
    maxDepth?: number;
    maxExtensionBytes?: number;
    maxRecords?: number;
    maxSourceBytes?: number;
    onProgress?: (progress: { completed: number; stage: string; total?: number }) => void;
    profile: 'mspdi-project-2007-plus-1';
    signal?: AbortSignal;
    sourceId?: string;
    sourceZone: string;
}

/**
 * Required identity translation returned alongside the revision-bound atomic preview.
 */
export interface GanttPastePreview extends GanttPreview {
    idMap: {
        assignments: readonly { from: GanttAssignmentRef; to: GanttAssignmentRef }[];
        dependencies: readonly { from: { dependencyId: string; projectId: string }; to: { dependencyId: string; projectId: string } }[];
        segments: readonly { from: string; task: GanttTaskRef; to: string }[];
        tasks: readonly { from: GanttTaskRef; to: GanttTaskRef }[];
    };
    cancel(): void;
    commit(): Promise<GanttTransactionResult>;
    getProposal(): GanttReadonly<GanttProposal>;
}

/**
 * Friendly finite numeric input or exact decimal spelling. Unsafe integer numbers reject.
 */
export type GanttQuantityValue = number | GanttDecimal;

/**
 * Recursively readonly snapshot data; runtime callbacks keep their callable signatures.
 */
export type GanttReadonly<T> = T extends (...args: never[]) => unknown ? T : T extends readonly (infer U)[] ? readonly GanttReadonly<U>[] : T extends object ? { readonly [K in keyof T]: GanttReadonly<T[K]> } : T;

/**
 * Readonly JSON data carried by custom cells.
 */
export type GanttReadonlyJson = string | number | boolean | null | readonly GanttReadonlyJson[] | { readonly [key: string]: GanttReadonlyJson };

/**
 * Atomic operation result. Success does not imply a complete schedule; failures carry diagnostics.
 */
export type GanttResult<T> = { diagnostics: readonly GanttDiagnostic[]; ok: true; value: T } | { diagnostics: readonly GanttDiagnostic[]; ok: false; reason: 'invalid' | 'unsupported' | 'conflict' | 'stale' | 'cancelled' | 'disposed' | 'failed' };

/**
 * Which Grid and Timeline gestures may change the selection. `'single'` selects one task per click, `'multiple'` adds Ctrl/Cmd+click, Shift+click, Space, Shift+Up/Down and Ctrl/Cmd+A, and `'none'` leaves the selection to the application.
 */
export type GanttSelectionMode = 'none' | 'single' | 'multiple';

/**
 * Native taskbar paint, or a fixed layer painted by a matching taskbar template.
 */
export type GanttTaskbarShell = 'default' | 'none';

/**
 * Section of the task editor.
 */
export type GanttTaskEditorSection = 'general' | 'dependencies' | 'schedule' | 'constraints' | 'effort' | 'actual-progress' | 'remaining-time' | 'protected' | 'splits' | 'advanced' | 'calendar';

/**
 * Drag or resize preview phase; cancelled stop events do not promise an authored transaction.
 */
export interface GanttTaskGestureEvent extends GanttTaskInteractionEvent {
    before: GanttTaskBounds;
    cancelled: boolean;
    el: HTMLElement | null;
    jsEvent: MouseEvent | PointerEvent | KeyboardEvent;
    phase: 'start' | 'move' | 'stop';
    preview: GanttTaskBounds | null;
    ref: GanttTaskRef;
    schedule: GanttReadonly<GanttTaskSchedule> | null;
    task: GanttReadonly<GanttTaskRecord>;
    view: GanttView;
}

/**
 * Task gesture with the explicitly edited start or finish edge.
 */
export interface GanttTaskResizeEvent extends GanttTaskGestureEvent {
    before: GanttTaskBounds;
    cancelled: boolean;
    edge: 'start' | 'finish';
    el: HTMLElement | null;
    jsEvent: MouseEvent | PointerEvent | KeyboardEvent;
    phase: 'start' | 'move' | 'stop';
    preview: GanttTaskBounds | null;
    ref: GanttTaskRef;
    schedule: GanttReadonly<GanttTaskSchedule> | null;
    task: GanttReadonly<GanttTaskRecord>;
    view: GanttView;
}

/**
 * Unwrapped structural content, including implicit, context and named fields.
 */
export type GanttTemplateContext<T> = { $implicit: T; context: T } & T;

/**
 * Named public units. Canonical documents store decimal-string seconds.
 */
export type GanttTimeUnit = 'second' | 'minute' | 'hour' | 'day' | 'week';

/**
 * Outline, clipboard and link command that the toolbar model runs.
 */
export type GanttToolbarCommand = 'insert-task' | 'add-summary' | 'indent' | 'outdent' | 'duplicate-subtree' | 'delete-subtree' | 'copy-cells' | 'paste-cells' | 'link-tasks' | 'unlink-tasks';

/**
 * One control of the copied toolbar, for its `commandIds` input: the Undo and Redo buttons, Add task, Edit selected, the plan view select,
 * each More actions command, and each Plan tools tab (`'move-task'`, `'set-progress'`, `'reschedule'`, `'baselines'` and `'duplication-links'`).
 */
export type GanttToolbarCommandId = 'undo' | 'redo' | 'add-task' | 'edit' | 'view' | GanttToolbarCommand | 'move-task' | 'set-progress' | 'reschedule' | 'baselines' | 'duplication-links';

/**
 * Session view for tasks, resources, or assignments.
 */
export type GanttView = 'tasks' | 'resources' | 'assignments';

/**
 * Exports every supported data sheet by default. Nonexact native-only data needs explicit acceptance.
 */
export interface GanttXlsxExportOptions extends Partial<GanttXlsxImportOptions> {
    acceptedLossIds?: readonly string[];
    deadlineMs?: number;
    maxCompressedBytes?: number;
    maxDepth?: number;
    maxExpandedBytes?: number;
    maxExtensionBytes?: number;
    maxRecords?: number;
    maxRowsPerSheet?: number;
    maxSheets?: number;
    maxSourceBytes?: number;
    onProgress?: (progress: { completed: number; stage: string; total?: number }) => void;
    profile?: 'primeui-gantt-data-1';
    signal?: AbortSignal;
}

/**
 * Validated IANA timezone name. A numeric offset alone is not a zone.
 */
export type GanttZone = string;

/**
 * Maps explicit CSV columns into one detached native table, validates the complete candidate, and leaves all stores unchanged.
 */
export declare const importGanttCsv: (text: string, mapping: GanttCsvMapping, options: GanttCsvImportOptions) => Promise<GanttResult<GanttImportCandidate>>;

/**
 * Parses detached UTF-8 MSPDI into a validated, reviewable candidate. Never fetches linked projects or mutates a store. MPP is unsupported.
 */
export declare const importGanttMspdi: (bytes: Uint8Array, options: GanttMspdiImportOptions) => Promise<GanttResult<GanttImportCandidate>>;

/**
 * Reads only the declared data profile, validates every sheet/header/scope, and returns a detached candidate. Malformed archives fail before acceptance.
 */
export declare const importGanttXlsx: (bytes: Uint8Array, options: GanttXlsxImportOptions) => Promise<GanttResult<GanttImportCandidate>>;

/**
 * Owns exactly the initial managed store until its injection scope is destroyed.
 */
export declare const injectGanttStore: (model: GanttReadonly<GanttModel>, options: Omit<GanttStoreOptions, 'mode'> & { mode?: 'managed' }) => GanttStore;

/**
 * Preserves original UTF-8 source bytes for read-only inspection without an editable-model cast.
 */
export declare const inspectGanttDocument: (text: string, options?: Partial<Limits>) => GanttResult<GanttInspection>;

/**
 * Registers the calculation runtime in an application-owned module Worker. Call during Worker startup.
 */
export declare const installGanttWorkerRuntime: () => void;

/**
 * Captures one immutable accepted revision and reviews its complete scene, font/script coverage, content bindings, assets and two-axis page estimate without mounting content or performing network work.
 */
export declare const preflightGanttExport: (snapshot: GanttReadonly<GanttSnapshot>, options: GanttExportOptions, source?: GanttReadonly<GanttExportContext>) => Promise<GanttResult<GanttExportPlan>>;

/**
 * Prepares the immutable paginated report without opening a dialog. Call print explicitly and close when its owner ends.
 */
export declare const prepareGanttPrint: (snapshot: GanttReadonly<GanttSnapshot>, options: Omit<GanttExportOptions, 'format'>, source?: GanttReadonly<GanttExportContext>) => Promise<GanttResult<GanttPreparedPrint>>;

/**
 * Previews one atomic paste. Invalid cells or unresolved external links never write a partial result.
 */
export declare const previewGanttPaste: (store: GanttStore, input: GanttClipboardFragment | string, options: GanttPasteOptions) => Promise<GanttResult<GanttPastePreview>>;

/**
 * Integrates accepted complete-graph demand and calendar capacity in explicit-zone civil buckets, retaining intraday overloads.
 */
export declare const queryGanttLoad: (snapshot: GanttSnapshot, options: { bucket: 'day' | 'week' | 'month'; range: GanttRange; resources?: readonly GanttResourceRef[]; zone: string }) => GanttResult<GanttLoadResult>;

/**
 * Compares an accepted schedule with an immutable baseline using signed current-minus-baseline quantities.
 */
export declare const queryGanttVariance: (snapshot: GanttSnapshot, baselineId: string) => GanttResult<GanttVarianceResult>;

/**
 * Resolves immutable runtime labels without changing stored model data. Invalid overrides throw.
 */
export declare const resolveGanttText: (overrides?: GanttTextOverrides) => Readonly<GanttText>;

/**
 * Saves the complete supported authored document in deterministic schema and collection order.
 */
export declare const serializeGanttModel: (model: GanttReadonly<GanttModel>) => GanttResult<string>;

/**
 * Formats an instant as the wall time in `zone`, always as YYYY-MM-DDTHH:mm:ss.SSS.
 */
export declare const toGanttCivilTime: (at: GanttInstant, zone: GanttZone) => GanttResult<GanttCivilTime>;

/**
 * Complete English labels and readable formatters for Gantt views.
 */
export interface ENGLISH_GANTT_TEXT {
    readonly actionsUnavailable: string;

    readonly actuals: string;

    readonly actualWork: string;

    readonly applyingTaskChange: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly assignment: string;

    readonly assignments: string;

    readonly assignmentUnits: string;

    readonly awaitingHostApproval: string;

    readonly baseline: string;

    readonly calculation: string;

    readonly calculationDiagnostics: string;

    readonly calendar: string;

    readonly cancel: string;

    readonly capacity: string;

    readonly captureBaseline: string;

    readonly checkingDependency: string;

    readonly checkingDependencyCancelable: string;

    readonly checkingTaskChange: string;

    readonly clipboardDenied: string;

    readonly columnsMissingProjectionReferences: string;

    readonly commit: string;

    readonly complete: string;

    readonly conflicted: string;

    readonly constraint: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly continuationPageColumns: string;

    readonly createDependency: string;

    readonly creatingDependency: string;

    readonly dateIntent: string;

    readonly dateIntentConflict: string;

    readonly day: string;

    readonly deleteDependency: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly demand: string;

    readonly dependencies: string;

    readonly dependencyDeclined: string;

    readonly dependencyDropTarget: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly dependencyId: string;

    readonly dependencySelfLink: string;

    readonly dependencySummaryTarget: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly diagnosticPlan: string;

    readonly dismiss: string;

    readonly duration: string;

    readonly editorRequired: string;

    readonly editTask: string;

    readonly error: string;

    readonly exclusiveSource: string;

    readonly expiredSession: string;

    readonly extensionTask: string;

    readonly fatal: string;

    readonly finish: string;

    readonly finishToFinish: string;

    readonly finishToStart: string;

    readonly formatAdditionalDiagnostics: (count: number, formattedCount: string) => string;

    readonly formatAssignmentUnits: (units: string) => string;

    readonly formatCollapseTaskLabel: (task: string) => string;

    readonly formatColumnWidthLabel: (header: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatContinuationInstructions: (none: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatContinuationReference: (source: string, linkedPages: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatContinuationTitle: (page: number) => string;

    readonly formatDeletedTasks: (count: number, formattedCount: string) => string;

    readonly formatDependencyCheckFailed: (detail?: string) => string;

    readonly formatDependencyHandleLabel: (action: string, task: string) => string;

    readonly formatDependencyLabel: (from: string, to: string, relationship: string) => string;

    readonly formatDiagnostic: (diagnostic: GanttDiagnostic) => string;

    readonly formatDiagnosticDetails: (message: string, entities: readonly string[]) => string;

    readonly formatDiagnosticEntity: (kind: string, identity: string, name?: string) => string;

    readonly formatExpandTaskLabel: (task: string) => string;

    readonly formatFieldHint: (label: string, hint: string) => string;

    readonly formatFocusAnnouncement: (task: string, row: string, rows: string, column?: string, columns?: string) => string;

    readonly formatGestureDiagnostic: (scope: string, severity: string, message: string, count: number, formattedCount: string) => string;
    /**
     * Full announcement after a task move commits. Adjustment is empty when none applies.
     */
    readonly formatGestureMoveComplete: (dateRange: string, adjustment: string) => string;
    /**
     * Full announcement when a task move starts. Dates and duration are already formatted.
     */
    readonly formatGestureMoveStart: (name: string, start: string, finish: string, duration: string) => string;

    readonly formatGesturePreview: (dateRange: string, message: string) => string;
    /**
     * Full announcement after a task resize commits. Adjustment is empty when none applies.
     */
    readonly formatGestureResizeComplete: (dateRange: string, adjustment: string) => string;
    /**
     * Full announcement when a task resize starts. The description includes the resized edge's date and the task duration.
     */
    readonly formatGestureResizeStart: (name: string, description: string) => string;

    readonly formatHorizontalScrollLabel: (grid: string) => string;

    readonly formatIndentedTasks: (count: number, formattedCount: string) => string;

    readonly formatInvalidLayout: (detail?: string) => string;

    readonly formatInvalidProjection: (detail?: string) => string;

    readonly formatInvalidTaskRefs: (binding: 'expanded' | 'selection') => string;

    readonly formatInvalidText: (detail?: string) => string;

    readonly formatLinksCreated: (count: number, formattedCount: string) => string;

    readonly formatLinksRemoved: (count: number, formattedCount: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatNextAppendixPage: (page: number) => string;

    readonly formatOutdentedTasks: (count: number, formattedCount: string) => string;

    readonly formatOverload: (overload: string, count: number, formattedCount: string) => string;

    readonly formatOverloadLabel: (overload: string, count: number, formattedCount: string, resource: string) => string;

    readonly formatPlanUpdated: (revision: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatPreviousAppendixPage: (page: number) => string;
    /**
     * Not used for duration or work.
     */
    readonly formatQuantityWithUnit: (value: string, unit: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatReportAppendixLink: (legend: string, page: number) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatReportFooter: (page: number, pages: number, documentId: string, revision: number, scope: string, scale: string, zone: string, direction: string, timeDirection: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatReportLegend: (legend: string, diagnostics: number) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatReportLinkContinuations: (legend: string, links: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatReportMetric: (metric: string, value: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatReportRange: (firstRow: number, lastRow: number, start: string, end: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly formatReportTitle: (project: string, report: string, diagnosticPlan?: string) => string;

    readonly formatResourceTimeline: (resources: string, timeline: string) => string;

    readonly formatSelectedTasks: (count: number, formattedCount: string) => string;

    readonly formatSkippedHiddenTasks: (count: number, formattedCount: string) => string;
    /**
     * Kind part of a Timeline summary bar label. `progress` is the 0 to 100 completion the default summary bar fills, and `formattedProgress` is that value as a percentage in the root locale.
     */
    readonly formatSummaryProgress: (kind: string, progress: number, formattedProgress: string) => string;

    readonly formatTaskChangeFailed: (detail?: string) => string;

    readonly formatTaskChangeFailure: (message: string) => string;

    readonly formatTaskDateRange: (start: string, finish: string) => string;

    readonly formatTaskDescription: (name: string, start: string, finish: string, duration: string, status: string) => string;

    readonly formatTaskDuration: (value: string, unit: GanttTimeUnit) => string;
    /**
     * Replaces the full accessible name and tooltip of a Timeline bar. `label` carries the completion the bar paints.
     */
    readonly formatTaskLabel: (task: GanttReadonly<GanttTaskRecord>, schedule: GanttReadonly<GanttTaskSchedule> | null, label: GanttTaskLabelContext) => string;

    readonly formatTaskStatus: (status: GanttTaskSchedule['status'] | 'pending') => string;

    readonly formatTimelineTaskLabel: (name: string, kind: string, dateRange: string, duration: string, status: string) => string;

    readonly formatUnscheduledTask: (name: string, status: string) => string;

    readonly formatWorkCapacity: (work: string, capacity: string) => string;

    readonly gestureAdjusted: string;

    readonly gestureManualStart: string;
    /**
     * Live announcement when a task move is cancelled.
     */
    readonly gestureMoveCancelled: string;
    /**
     * Live announcement when a task resize is cancelled.
     */
    readonly gestureResizeCancelled: string;

    readonly gridWidth: string;

    readonly hostApprovalHandoff: string;

    readonly hours: string;

    readonly inactive: string;

    readonly info: string;

    readonly invalidBaselineIds: string;

    readonly invalidCellWidth: string;

    readonly invalidColumns: string;

    readonly invalidDecimal: string;

    readonly invalidDirection: string;

    readonly invalidDisplayFormat: string;

    readonly invalidDraftIdentity: string;

    readonly invalidDuration: string;

    readonly invalidGridWidth: string;

    readonly invalidOutlineDestination: string;

    readonly invalidOverscan: string;

    readonly invalidPercent: string;

    readonly invalidProject: string;

    readonly invalidRowHeight: string;

    readonly invalidScale: string;

    readonly invalidShift: string;

    readonly invalidStore: string;

    readonly invalidTaskSelection: string;

    readonly invalidView: string;

    readonly invalidVirtualization: string;

    readonly invalidWholeNumber: string;

    readonly licenseVerificationFailed: string;

    readonly linkNeedsTwoTasks: string;

    readonly loadInterval: string;

    readonly manual: string;

    readonly manualDate: string;

    readonly mergeSplitsBeforeMilestone: string;

    readonly milestone: string;

    readonly month: string;

    readonly name: string;

    readonly newTask: string;

    readonly noAssignments: string;

    readonly noCapacity: string;

    readonly noDuration: string;

    readonly noFinish: string;

    readonly noLinksToRemove: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly none: string;

    readonly noResources: string;

    readonly noStart: string;

    readonly noWorkResources: string;

    readonly overload: string;

    readonly partial: string;

    readonly partialData: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly peak: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly peakUnits: string;

    readonly pending: string;

    readonly physicalCompletion: string;

    readonly plan: string;

    readonly planDiagnostics: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly preparedPrint: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly printTitle: string;

    readonly projectionSourceRequired: string;

    readonly readOnlyPlan: string;

    readonly redo: string;

    readonly releaseToCreateDependency: string;

    readonly remainingDuration: string;

    readonly remainingWork: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportAssignments: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportFilteredScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportForward: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportLtr: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportProjectScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportRangeScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportResourceLegend: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportResources: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportReverse: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportRtl: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportSchedule: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportScheduleLegend: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportSelectionScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly reportViewportScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    readonly resource: string;

    readonly resourceDiagnostics: string;

    readonly resources: string;

    readonly resourceViewsNotLoaded: string;

    readonly resourceWorkload: string;

    readonly reversedTaskDates: string;

    readonly save: string;

    readonly saved: string;

    readonly scheduled: string;

    readonly schedulingBound: string;

    readonly seconds: string;

    readonly selectionCleared: string;

    readonly splitFirst: string;

    readonly splitSecond: string;

    readonly staleDependency: string;

    readonly staleDraft: string;

    readonly staleGesture: string;

    readonly staleRecord: string;

    readonly start: string;

    readonly startToFinish: string;

    readonly startToStart: string;

    readonly status: string;

    readonly summary: string;

    readonly task: string;

    readonly taskChangeConflict: string;

    readonly taskChangeRejected: string;

    readonly taskNotAdded: string;

    readonly taskNotVisible: string;

    readonly taskOutsideProject: string;

    readonly tasks: string;

    readonly tasksAlreadyLinked: string;

    readonly timeline: string;

    readonly timelineRequired: string;

    readonly timeZone: string;

    readonly unchangedTaskDates: string;

    readonly undo: string;

    readonly unscheduled: string;

    readonly unsupported: string;

    readonly warning: string;

    readonly week: string;

    readonly withinCapacity: string;

    readonly work: string;

    readonly workloadDiagnostics: string;
}

/**
 * Controlled acceptance/rejection matching transaction, instance, epoch and complete base context.
 */
export type GanttAcknowledgement =
    | { base: GanttVersionContext; epoch: number; hostVersion?: { authority: string; token: string }; instanceId: string; resultRevision: number; status: 'accepted'; transactionId: GanttId }
    | { base: GanttVersionContext; diagnostics: readonly GanttDiagnostic[]; epoch: number; instanceId: string; status: 'rejected'; transactionId: GanttId };

/**
 * Session actions capture current revision and expire with their owner.
 */
export interface GanttActions {
    /**
     * Captures this root's accepted data, portable bindings and measured view without retaining framework content.
     */
    captureExportContext: () => GanttResult<GanttReadonly<GanttExportContext>>;

    closeEditor: () => GanttResult<void>;
    /**
     * Emits the native dependency candidate synchronously; a veto cancels its atomic transaction.
     */
    createDependency: (dependency: GanttDependencyRecord, jsEvent: GanttLinkCreateEvent['jsEvent']) => Promise<GanttTransactionResult>;

    edit: (task: GanttTaskRef) => GanttResult<void>;

    execute: (commands: readonly GanttCommand[], options?: { calculationPolicy?: 'require-feasible' | 'allow-conflicted'; id?: GanttId; origin?: GanttOrigin }) => Promise<GanttTransactionResult>;

    getAvailability: (actionId: string) => { diagnostics: readonly GanttDiagnostic[]; enabled: boolean };
    /**
     * Links the tasks in the given order, finish-to-start with zero lag, as one transaction. Collapsed or filtered tasks, summaries and pairs that are already linked are skipped.
     * `linkCreate` fires once for each new pair with `jsEvent`, and a veto on any pair cancels them all. Resolves `noop` when fewer than two tasks remain or every pair is already linked.
     */
    linkTasks: (tasks: readonly GanttTaskRef[], jsEvent: GanttLinkCreateEvent['jsEvent']) => Promise<GanttTransactionResult>;

    redo: () => Promise<GanttTransactionResult>;

    reveal: (task: GanttTaskRef) => GanttResult<void>;

    select: (tasks: readonly GanttTaskRef[]) => GanttResult<void>;

    setExpanded: (tasks: readonly GanttTaskRef[]) => GanttResult<void>;

    setProjection: (value: GanttProjection) => GanttResult<void>;
    /**
     * Resolves with the terminal outcome of a transaction result from this root's store.
     * A result that is not pending resolves to itself. Resolves null only when the signal aborts first.
     * Aborting stops waiting; it does not cancel the transaction (use store.cancel for that).
     * A supplied store that returns its own receipt objects is followed through its public commits;
     * a rejection it does not publish leaves the promise open until the signal aborts.
     * Never rejects.
     */
    settled: (result: GanttTransactionResult, options?: { signal?: AbortSignal }) => Promise<GanttTransactionResult | null>;

    setView: (view: GanttView) => GanttResult<void>;

    undo: () => Promise<GanttTransactionResult>;
    /**
     * Removes the links among two or more tasks, or every link of a single task, as one transaction. Collapsed or filtered tasks are skipped. Resolves `noop` when there is nothing to remove.
     */
    unlinkTasks: (tasks: readonly GanttTaskRef[]) => Promise<GanttTransactionResult>;
}

/**
 * Historical task facts and remaining quantities. Ordinary scheduling cannot move actual segments.
 */
export interface GanttActuals {
    duration?: GanttDuration;

    finish?: GanttInstant;

    remainingDuration?: GanttDuration;

    remainingWork?: GanttWork;

    segments: readonly GanttActualSegment[];

    start?: GanttInstant;

    work?: GanttWork;
}

/**
 * Task-local historical interval; corrections require the explicit actuals command.
 */
export interface GanttActualSegment {
    id: GanttId;

    protected: boolean;

    range: GanttRange;

    work?: GanttWork;
}

/**
 * Actuals correction draft. Dates are civil strings in the form's zone.
 */
export interface GanttActualsFormDraft {
    duration: GanttQuantityDraft;

    finish: string;

    reason: string;

    remainingDuration: GanttQuantityDraft;

    remainingWork: GanttQuantityDraft;

    segments: (Omit<GanttActualSegment, 'range'> & { range: { end: string; start: string } })[];

    start: string;

    work: GanttQuantityDraft;
}

/**
 * Detached output bytes with the exact captured authored revision and loss report.
 */
export interface GanttArtifact {
    bytes: Uint8Array;

    context: GanttVersionContext;

    diagnostics: readonly GanttDiagnostic[];

    filename: string;

    losses: GanttImportCandidate['losses'];

    mediaType: string;
}

/**
 * Explicit raster asset bytes; no implicit URL fetch.
 */
export interface GanttAssetSource {
    bytes: Uint8Array;

    id: string;

    mediaType: 'image/png' | 'image/jpeg';
}

/**
 * Assignment draft, captured with the record it edits.
 */
export interface GanttAssignmentFormDraft {
    actualPeriods: GanttAssignmentPeriodDraft[];

    actualWork: GanttQuantityDraft;

    contour: GanttAssignmentRecord['contour']['kind'];

    materialUnit: string;

    periods: GanttAssignmentPeriodDraft[];

    quantity: string;

    reason: string;

    record: GanttReadonly<GanttAssignmentRecord>;

    remainingWork: GanttQuantityDraft;

    units: string;

    work: GanttQuantityDraft;
}

/**
 * One contour or actual period of an assignment draft. Dates are civil strings in the form's zone.
 */
export interface GanttAssignmentPeriodDraft {
    end: string;

    protected: boolean;

    start: string;

    units: string;

    work: GanttQuantityDraft;
}

/**
 * Stable task/resource allocation. Multiple assignments may share a task/resource pair.
 */
export interface GanttAssignmentRecord {
    actualPeriods?: readonly { protected: boolean; range: GanttRange; work: GanttWork }[];

    actualWork?: GanttWork;

    contour: GanttContour;

    data?: Readonly<Record<string, GanttJson>>;

    extension?: GanttExtensionRecord;

    id: GanttId;

    kind: 'work' | 'material' | 'cost' | 'extension';

    material?: GanttMaterial;

    materialPeriods?: readonly { range: GanttRange; value: GanttMaterial }[];

    participation: 'driving' | 'report-only';

    projectId: GanttId;

    rateSelection?: { rateId: GanttId; tableId: GanttId };

    remainingWork?: GanttWork;

    resource: GanttResourceRef;

    task: GanttTaskRef;

    units?: GanttDecimal;

    work?: GanttWork;
}

/**
 * Assignment identity qualified by its owning project.
 */
export interface GanttAssignmentRef {
    assignmentId: GanttId;

    projectId: GanttId;
}

/**
 * Scoped authored record changes, zero-based array positions and non-collection metadata.
 */
export interface GanttAuthoredDelta {
    readonly document: { readonly after: GanttDocumentMetadata; readonly before: GanttDocumentMetadata } | null;

    readonly order: readonly GanttAuthoredOrderDelta[];

    readonly records: readonly GanttAuthoredRecordDelta[];
}

/**
 * Complete serializable authored collections, including typed readiness data without recursive versions.
 */
export interface GanttAuthoredState {
    assignments: readonly GanttAssignmentRecord[];

    baselines: readonly GanttBaselineRecord[];

    calendars: readonly GanttCalendarRecord[];

    costs: readonly GanttCostRecord[];

    customFields: readonly GanttCustomField[];

    dependencies: readonly GanttDependencyRecord[];

    extensions: readonly GanttExtensionRecord[];

    externalIds: readonly GanttExternalId[];

    levelingDecisions: readonly GanttLevelingDecision[];

    projects: readonly GanttProjectRecord[];

    rateTables: readonly GanttRateTable[];

    resources: readonly GanttResourceRecord[];

    tasks: readonly GanttTaskRecord[];
}

/**
 * Immutable captured task/assignment/calendar/conversion data. Historical task refs survive live deletion.
 */
export interface GanttBaselineRecord {
    assignments: readonly GanttAssignmentRecord[];

    calendars: readonly GanttCalendarRecord[];

    capturedAt: GanttInstant;

    context: GanttVersionContext;

    costs: readonly GanttCostRecord[];

    externalSlot?: number;

    id: GanttId;

    name: string;
    /**
     * Captured conversion settings keep historical work independent of later project changes.
     */
    projectSettings: readonly { projectId: GanttId; settings: GanttProjectSettings }[];
    /**
     * Historical task references resolve in this capture and survive current-task deletion.
     */
    tasks: readonly { duration?: GanttDuration; finish?: GanttInstant; segments: readonly GanttSegment[]; start?: GanttInstant; task: GanttTaskRef; work?: GanttWork }[];
}

/**
 * Complete runtime job identity, authored source revision, calculation semantics and timezone provenance.
 */
export interface GanttCalculationContext {
    calculationVersion: string;

    epoch: number;

    instanceId: string;

    requestId: string;

    scope: GanttCalculationScope;

    source: GanttVersionContext;

    timezoneRules: { pinned: boolean; provider: string; version: string };
}

/**
 * Immutable calculation request sent to a caller-owned executor.
 */
export interface GanttCalculationRequest {
    context: GanttCalculationContext;

    model: GanttReadonly<GanttModel>;
}

/**
 * Explicit single-project, reserved cluster or versioned extension calculation scope.
 */
export type GanttCalculationScope = { kind: 'project'; projectId: GanttId } | { direction: 'forward' | 'backward'; kind: 'cluster'; projectIds: readonly GanttId[] } | { kind: 'extension'; value: GanttExtensionRecord };

/**
 * Calendar editor state and commands. Shifts are civil times in the calendar's own zone. Inside `p-gantt-editor` it falls back to the edited task's calendar.
 */
export interface GanttCalendarEditorModel {
    constructor: () => GanttCalendarEditorModel;
    /**
     * True from a submission until its terminal outcome.
     */
    readonly busy: Signal<boolean>;
    /**
     * Calendar to edit. Inside `p-gantt-editor` it falls back to the edited task's calendar, then its project's calendar.
     */
    readonly calendarId: InputSignal<string | undefined>;
    /**
     * Other calendars that can be the base. Add your own option for no base calendar.
     */
    readonly calendars: Signal<readonly { id: string; name: string }[]>;
    /**
     * ISO weekdays, Monday first.
     */
    readonly days: readonly Day[];
    /**
     * Calendar draft and its raw whole-number entries, or null while no calendar is found.
     */
    readonly draft: Signal<GanttCalendarFormDraft | null>;
    /**
     * True when the form can submit: not busy, and the root allows edits.
     */
    readonly enabled: Signal<boolean>;
    /**
     * Unique id for the element that lists `messages`.
     */
    readonly errorId: string;
    /**
     * Diagnostics of the last submission or field check. They reset when the root actions change.
     */
    readonly issues: Signal<ReadonlyArray<GanttDiagnostic>>;
    /**
     * Readable messages for `issues`, built from the root text.
     */
    readonly messages: Signal<ReadonlyArray<string>>;
    /**
     * True while a controlled store holds the submitted transaction.
     */
    readonly pending: Signal<boolean>;
    /**
     * Stored calendar being edited, or undefined.
     */
    readonly record: Signal<CalendarRecord>;
    /**
     * Recurrence kinds an exception can author.
     */
    readonly recurrence: readonly ('dates' | 'weekly' | 'yearly')[];
    /**
     * Resolved root text for field labels and messages.
     */
    readonly text: Signal<Readonly<GanttText>>;
    /**
     * Zone of entered dates: the root display zone when the draft opened.
     */
    readonly zone: Signal<string>;
    /**
     * Adds an empty date-range exception.
     */
    addOverride: () => void;
    /**
     * Adds an empty shift to an exception.
     */
    addOverrideShift: (index: number) => void;
    /**
     * Adds an empty shift to a day and returns its index.
     */
    addShift: (section: WeekSection, owner: number, day: Day) => number;
    /**
     * Adds a dated workweek that starts as a copy of the standard week.
     */
    addWorkweek: () => void;
    /**
     * Whether a standard weekday has valid shifts to copy.
     */
    canCopyDay: (day: Day) => boolean;
    /**
     * Whether a standard weekday can go back to the base calendar's shifts.
     */
    canInherit: (section: WeekSection, owner: number, day: Day) => boolean;
    /**
     * Chooses which instant the entry at `path` means. Editing that entry clears the choice.
     */
    chooseCivil: (path: string, choice: GanttCivilChoice) => void;
    /**
     * The instants a date entry can mean when its wall time falls in a daylight-saving gap or overlap, earlier first. Empty otherwise. `path` is the draft path, such as `'start'` or `'actual.segments.0.range.end'`.
     */
    civilChoices: (path: string) => readonly { at: GanttInstant; choice: GanttCivilChoice; selected: boolean }[];
    /**
     * Milliseconds from start clock to end clock, ignoring the end day. NaN while a clock is incomplete.
     */
    clockOrder: (shift: GanttLocalShift) => number;
    /**
     * Copies one standard weekday's shifts to Monday through Friday.
     */
    copyDayToWeekdays: (day: Day) => void;
    /**
     * Sets the name, zone or base calendar. An empty base clears it.
     */
    field: (field: 'name' | 'zone' | 'baseId', value: string) => void;
    /**
     * The form field a diagnostic points at, or null.
     */
    fieldOf: (diagnostic: GanttDiagnostic) => GanttFormField | null;
    /**
     * Whether a current issue points at `field`.
     */
    invalid: (field: GanttFormField) => boolean;
    /**
     * Whether a standard weekday inherits its shifts from the base calendar.
     */
    isInherited: (section: WeekSection, owner: number, day: Day) => boolean;
    /**
     * Sets a raw whole-number entry, such as a priority. It is checked on save.
     */
    number: (section: NumberSection, index: number, field: string, value: string) => void;
    /**
     * Raw whole-number entry to show, or the stored value.
     */
    numberValue: (section: NumberSection, index: number, field: string, fallback: number) => string;
    /**
     * Sets the reason of an exception.
     */
    override: (index: number, field: 'reason', value: string) => void;
    /**
     * Sets the start, end or end day of an exception shift.
     */
    overrideShift: (owner: number, index: number, field: 'start' | 'end' | 'endDay', value: string) => void;
    /**
     * Removes an exception.
     */
    removeOverride: (index: number) => void;
    /**
     * Removes an exception shift.
     */
    removeOverrideShift: (owner: number, index: number) => void;
    /**
     * Removes a weekday shift.
     */
    removeShift: (section: WeekSection, owner: number, day: Day, index: number) => void;
    /**
     * Removes a dated workweek.
     */
    removeWorkweek: (index: number) => void;
    /**
     * Returns a standard weekday to the base calendar's shifts.
     */
    restoreBase: (day: Day) => void;
    /**
     * Sets the start, end or recurrence kind of an exception rule. Switching kinds keeps the other kind's entries.
     */
    rule: (index: number, field: 'start' | 'end' | 'kind', value: string) => void;
    /**
     * Validates and saves the calendar. Resolves null when nothing was submitted or the editor moved on.
     */
    save: () => Promise<GanttTransactionResult | null>;
    /**
     * Makes a day working or nonworking. Returns the index of a new empty shift to fill in, or null.
     */
    setWorking: (section: WeekSection, owner: number, day: Day, working: boolean) => number | null;
    /**
     * Whether to show a shift as invalid: complete and wrong, or wrong after a failed save.
     */
    shiftInvalid: (shift: GanttLocalShift) => boolean;
    /**
     * Problem with a shift, or null when it is valid.
     */
    shiftIssue: (shift: GanttLocalShift) => GanttDiagnostic | null;
    /**
     * Authored shifts of one day.
     */
    shifts: (section: WeekSection, owner: number, day: number) => readonly GanttLocalShift[];
    /**
     * Toggles a weekday of a weekly exception.
     */
    toggleDay: (index: number, day: number) => void;
    /**
     * Sets the start, end or end day of a weekday shift.
     */
    updateShift: (section: WeekSection, owner: number, day: Day, index: number, field: 'start' | 'end' | 'endDay', value: string) => void;
    /**
     * Shifts that apply to a day, including inherited ones.
     */
    visibleShifts: (section: WeekSection, owner: number, day: Day) => readonly GanttLocalShift[];
    /**
     * Weekdays of the standard week or of a dated workweek.
     */
    week: (section: WeekSection, owner?: number) => readonly GanttWeekday[];
    /**
     * Sets the first or last date of a dated workweek.
     */
    workweek: (index: number, field: 'start' | 'end', value: string) => void;
}

/**
 * Calendar draft: the record and raw whole-number entries keyed by owner and field.
 */
export interface GanttCalendarFormDraft {
    numbers: Record<string, string>;

    record: GanttCalendarRecord;
}

/**
 * Factory calendar input with omitted workweeks, overrides and DST policy defaulted.
 */
export type GanttCalendarInput = Omit<GanttCalendarRecord, 'workweeks' | 'overrides' | 'dst'> & Partial<Pick<GanttCalendarRecord, 'workweeks' | 'overrides' | 'dst'>>;

/**
 * Final calendar rule level. Higher priority wins; equal-priority applicable overlap rejects.
 */
export interface GanttCalendarOverride {
    id: GanttId;

    priority: number;

    reason: string;

    rule: GanttCalendarRule;

    shifts: readonly GanttLocalShift[];
}

/**
 * Acyclic calendar inheritance with weekday replacement, workweeks, overrides and explicit DST policy.
 */
export interface GanttCalendarRecord {
    baseId?: GanttId;

    dst: { fold: 'both'; gap: 'next-valid' };

    id: GanttId;

    name: string;

    overrides: readonly GanttCalendarOverride[];

    week: readonly GanttWeekday[];

    workweeks: readonly { end: GanttDate; id: GanttId; priority: number; start: GanttDate; week: readonly GanttWeekday[] }[];

    zone: GanttZone;
}

/**
 * Inclusive dated, weekly or yearly override recurrence, or a preserved extension rule.
 */
export type GanttCalendarRule =
    | { end: GanttDate; kind: 'dates'; start: GanttDate }
    | { end: GanttDate; intervalWeeks: number; kind: 'weekly'; start: GanttDate; weekdays: readonly number[] }
    | { day: number; end: GanttDate; kind: 'yearly'; month: number; start: GanttDate }
    | { kind: 'extension'; value: GanttExtensionRecord };

/**
 * Immutable feature availability. Missing or deferred capabilities never imply enabled behavior.
 */
export interface GanttCapability {
    id: string;

    reason?: string;

    status: 'enabled' | 'not-loaded' | 'deferred' | 'unsupported';

    version?: string;
}

/**
 * Nonoverlapping capacity replacement interval; units may exceed one.
 */
export interface GanttCapacityPoint {
    range: GanttRange;

    units: GanttDecimal;
}

/**
 * Current cell data and actions.
 */
export interface GanttCellContext {
    readonly actions: GanttActions;

    readonly column: Signal<GanttReadonly<GanttColumn>>;

    readonly schedule: Signal<GanttReadonly<GanttTaskSchedule> | null>;

    readonly task: Signal<GanttReadonly<GanttTaskRecord>>;

    readonly value: Signal<GanttReadonlyJson>;
}

/**
 * Structural cell content selected by column ID, with an optional fallback.
 */
export interface GanttCellDef {
    constructor: () => GanttCellDef;
    /**
     * Exact column ID; omitted, null or empty selects fallback content.
     */
    readonly pGanttCellDef: InputSignal<string | null>;
    /**
     * Portable output representation identity, retained independently of runtime content.
     */
    readonly pGanttCellDefExportRepresentationId: InputSignal<string | undefined>;
    /**
     * Typed template used for the current cell.
     */
    readonly template: TemplateRef<GanttCellTemplateContext>;
    /**
     * Narrows implicit, context and named fields for strict Angular templates.
     */
    ngTemplateContextGuard: (_directive: GanttCellDef, _context: unknown) => _context is GanttCellTemplateContext;
}

/**
 * Current cell data; a rendered cell never owns authored state.
 */
export interface GanttCellPayload {
    actions: GanttActions;

    column: GanttColumn;

    schedule: GanttTaskSchedule | null;

    task: GanttTaskRecord;

    value: GanttJson;
}

/**
 * Current readonly cell data exposed by pGanttCellDef.
 */
export interface GanttCellTemplateContext {
    $implicit: GanttReadonly<Pick<GanttCellPayload, 'task' | 'schedule' | 'column' | 'actions'>> & { readonly value: GanttReadonlyJson };

    readonly actions: GanttReadonly<GanttActions>;

    readonly column: GanttReadonly<GanttColumn>;

    context: GanttReadonly<Pick<GanttCellPayload, 'task' | 'schedule' | 'column' | 'actions'>> & { readonly value: GanttReadonlyJson };

    readonly schedule: GanttReadonly<GanttTaskSchedule> | null;

    readonly task: GanttReadonly<GanttTaskRecord>;

    readonly value: GanttReadonlyJson;
}

/**
 * Complete authored before/after records. Readiness fields participate in atomic edits and history.
 */
export type GanttChange =
    | { [K in GanttCollection]: { after: GanttReadonly<GanttCollections[K]> | null; before: GanttReadonly<GanttCollections[K]> | null; collection: K; key: GanttRecordKey } }[GanttCollection]
    | { after: GanttReadonly<GanttModel>; before: GanttReadonly<GanttModel>; collection: 'document' };

/**
 * Native and rectangular text representations of the same selection.
 */
export interface GanttClipboard {
    native: GanttClipboardFragment;

    tsv: string;
}

/**
 * Versioned inert task/subtree fragment. The source document retains typed references and readiness facts.
 */
export interface GanttClipboardFragment {
    model: GanttReadonly<GanttModel>;

    selection: readonly GanttTaskRef[];

    version: 1;
}

/**
 * Complete typed authored record inventory for put/remove commands and before/after changes.
 */
export interface GanttCollections {
    assignments: GanttAssignmentRecord;

    baselines: GanttBaselineRecord;

    calendars: GanttCalendarRecord;

    costs: GanttCostRecord;

    customFields: GanttCustomField;

    dependencies: GanttDependencyRecord;

    extensions: GanttExtensionRecord;

    externalIds: GanttExternalId;

    levelingDecisions: GanttLevelingDecision;

    projects: GanttProjectRecord;

    provenance: GanttProvenance;

    rateTables: GanttRateTable;

    resources: GanttResourceRecord;

    scenarios: GanttScenarioRecord;

    tasks: GanttTaskRecord;

    versions: GanttVersionRecord;
}

/**
 * Portable grid column, independent of rendered cells.
 */
export interface GanttColumn {
    header: string;

    id: string;
    /**
     * Keeps the column at the inline start while the grid scrolls, default false. Locking pauses while the locked columns are as wide as the grid pane or wider.
     */
    locked?: boolean;
    /**
     * Smallest width in pixels, default 0.
     */
    minWidth?: number;

    value: GanttColumnValue;
    /**
     * Width in pixels, default 160, never below `minWidth`. Columns keep this width; the last visible column stretches to fill any extra space in the grid pane.
     */
    width?: number;
}

/**
 * Built-in or declared custom column data.
 */
export type GanttColumnValue = { field: 'name' | 'start' | 'finish' | 'duration' | 'work' | 'physicalCompletion' | 'resources' | 'wbs'; kind: 'builtin' } | { fieldId: GanttId; kind: 'custom' };

/**
 * Frozen edit-version-1 command union. Unsupported extension commands fail rather than succeed as noops.
 */
export type GanttCommand =
    | { [K in GanttCollection]: { collection: K; kind: 'put'; record: GanttCollections[K] } | { collection: K; key: GanttRecordKey; kind: 'remove' } }[GanttCollection]
    | { kind: 'move-task'; order: number; parentId: GanttId | null; task: GanttTaskRef }
    | { at: GanttInstant; edge: 'start' | 'finish'; intent: 'bound' | 'manual'; kind: 'set-task-date'; task: GanttTaskRef }
    | { actuals: GanttActuals; assignments?: readonly GanttAssignmentRecord[]; kind: 'correct-actuals'; reason: string; task: GanttTaskRef }
    | { kind: 'redistribute-work'; shares: readonly { assignmentId: GanttId; work: GanttWork }[]; task: GanttTaskRef }
    | { at: GanttInstant; id: GanttId; kind: 'capture-baseline'; name: string; projectId: GanttId }
    | { expectedCapturedAt: GanttInstant; kind: 'replace-baseline'; record: GanttBaselineRecord }
    | { after: GanttInstant; kind: 'reschedule-remaining'; projectId: GanttId; tasks: readonly GanttTaskRef[] }
    | { kind: 'replace-document'; model: GanttModel }
    | { kind: 'extension'; value: GanttExtensionRecord };

/**
 * The admitted transaction summary and exact authored and calculated changes for one acceptance.
 */
export interface GanttCommit {
    readonly authored: GanttAuthoredDelta;

    readonly basePublication: GanttPublicationRef;

    readonly publication: GanttPublicationRef;

    readonly scheduled: GanttScheduledDelta;

    readonly transaction: GanttReadonly<Pick<GanttTransaction, 'id' | 'base' | 'origin'>>;
}

/**
 * Explicit bound intent. Extension constraints retain namespace/version and require capability support.
 */
export type GanttConstraint =
    { kind: 'asap' | 'alap' } | { at: GanttInstant; kind: 'must-start' | 'must-finish' | 'start-not-before' | 'start-not-after' | 'finish-not-before' | 'finish-not-after' } | { kind: 'extension'; value: GanttExtensionRecord };

/**
 * Reactive state of the nearest mounted root.
 */
export interface GanttContext {
    readonly actions: GanttActions;
    /**
     * IANA zone used for displayed dates and copied date entry: root `displayZone`, else the active project's zone, else 'UTC'.
     */
    readonly displayZone: Signal<GanttZone>;
    /**
     * BCP 47 locale for numbers, dates and collation. Root `locale` input; default 'en-US'.
     */
    readonly locale: Signal<string>;

    readonly projection: Signal<GanttProjection>;

    readonly selection: Signal<readonly GanttTaskRef[]>;

    readonly snapshot: Signal<GanttReadonly<GanttSnapshot>>;

    readonly store: Signal<GanttStore>;
    /**
     * Resolved interface text: the root `text` overrides over English.
     */
    readonly text: Signal<Readonly<GanttText>>;

    readonly view: Signal<GanttView>;
}

/**
 * Explicit work/units profile. Periods cannot overlap; units demand is zero outside listed periods.
 */
export type GanttContour =
    { kind: 'flat' } | { kind: 'units'; periods: readonly { range: GanttRange; units: GanttDecimal }[] } | { kind: 'work'; periods: readonly { range: GanttRange; work: GanttWork }[] } | { kind: 'extension'; value: GanttExtensionRecord };

/**
 * Qualified project, task or assignment ownership of recorded costs.
 */
export type GanttCostOwner = { kind: 'project'; projectId: GanttId } | { kind: 'task'; task: GanttTaskRef } | { assignment: GanttAssignmentRef; kind: 'assignment' };

/**
 * Optional fixed accrual plus typed planned/actual/remaining/baseline recorded series.
 */
export interface GanttCostRecord {
    fixed?: { accrual: 'start' | 'prorated' | 'finish'; value: GanttMoney };

    id: GanttId;

    owner: GanttCostOwner;

    series: readonly GanttCostSeries[];
}

/**
 * Recorded cost periods and source revision. Imported calculated data is not recalculated by V1.
 */
export interface GanttCostSeries {
    baselineId?: GanttId;

    kind: 'planned' | 'actual' | 'remaining' | 'baseline';

    periods: readonly { range: GanttRange; value: GanttMoney }[];

    provenance: { calculationVersion?: string; kind: 'authored' | 'imported' | 'calculated'; sourceId: string; sourceRevision: number };

    total?: GanttMoney;
}

/**
 * Typed column mapping. Quantity columns require a unit; project-local dates require an explicit IANA sourceZone.
 */
export interface GanttCsvColumn {
    dateConvention?: 'instant' | 'project-local';

    field: string;

    source: string;

    sourceZone?: string;

    type: 'text' | 'integer' | 'decimal' | 'boolean' | 'quantity' | 'instant' | 'date' | 'json';

    unit?: GanttTimeUnit;
}

/**
 * Explicit CSV table and resource bounds. Default delimiter is comma; the first row is a header.
 */
export interface GanttCsvImportOptions {
    /**
     * Positive finite parse/mapping deadline; defaults to 60,000 milliseconds.
     */
    deadlineMs?: number;

    delimiter?: string;

    formulaPolicy: 'escape' | 'reject' | 'raw';
    /**
     * Maximum nesting depth; defaults to 64.
     */
    maxDepth?: number;
    /**
     * Maximum combined extension JSON bytes; defaults to 8 MiB.
     */
    maxExtensionBytes?: number;
    /**
     * Maximum total records; defaults to 1,000,000.
     */
    maxRecords?: number;
    /**
     * Maximum UTF-8 source bytes; defaults to 64 MiB.
     */
    maxSourceBytes?: number;
    /**
     * Receives bounded parsing/mapping progress without changing a live store.
     */
    onProgress?: (progress: { completed: number; stage: string; total?: number }) => void;
    /**
     * Caller-owned cancellation signal, used only while this operation runs.
     */
    signal?: AbortSignal;

    table: GanttCsvTable;
}

/**
 * Base document supplies scope, referenced records and conversion settings. Only the explicitly selected table is replaced in the candidate.
 */
export interface GanttCsvMapping {
    columns: readonly GanttCsvColumn[];

    model: GanttReadonly<GanttModel>;
}

/**
 * Single reporting currency and explicit rounding policy. V1 preserves it without calculating costs.
 */
export interface GanttCurrencyPolicy {
    currency: string;

    fractionDigits: number;

    roundAt: 'line' | 'total';

    rounding: 'half-even' | 'half-up' | 'toward-zero';
}

/**
 * Declared custom data definition; task and assignment keys use namespace:name.
 */
export interface GanttCustomField {
    id: GanttId;

    name: string;

    namespace: string;

    owner: 'task' | 'assignment';

    required: boolean;

    valueType: 'text' | 'decimal' | 'boolean' | 'instant' | 'date' | 'json';
}

/**
 * Timeline activation at an instant in the display zone; task identifies an optional row.
 */
export interface GanttDateInteractionEvent {
    at: GanttInstant;

    jsEvent: MouseEvent | PointerEvent | KeyboardEvent;

    task: GanttTaskRef | null;

    view: GanttView;
}

/**
 * Dependency editor state and commands for the edited task. Extend it inside `p-gantt-editor`.
 */
export interface GanttDependencyEditorModel {
    constructor: () => GanttDependencyEditorModel;
    /**
     * Task being edited, or null while no task is open.
     */
    readonly activeTask: Signal<GanttReadonly<GanttTaskRecord> | null>;
    /**
     * Whether the add-dependency form is open.
     */
    readonly adding: Signal<boolean>;
    /**
     * True from a submission until its terminal outcome.
     */
    readonly busy: Signal<boolean>;
    /**
     * Calendars a lag can use by name. Add your own options for the successor, predecessor and project calendars.
     */
    readonly calendars: Signal<readonly { id: string; name: string }[]>;
    /**
     * New dependency fields as the user entered them.
     */
    readonly draft: Signal<GanttDependencyFormDraft>;
    /**
     * True when the form can submit: not busy, and the root allows edits.
     */
    readonly enabled: Signal<boolean>;
    /**
     * Unique id for the element that lists `messages`.
     */
    readonly errorId: string;
    /**
     * Diagnostics of the last submission or field check. They reset when the root actions change.
     */
    readonly issues: Signal<ReadonlyArray<GanttDiagnostic>>;
    /**
     * Lag units the form accepts.
     */
    readonly lagUnits: readonly GanttDependencyFormDraft['lagUnit'][];
    /**
     * Dependencies that start or end at the edited task.
     */
    readonly links: Signal<readonly DependencyLink[]>;
    /**
     * Readable messages for `issues`, built from the root text.
     */
    readonly messages: Signal<ReadonlyArray<string>>;
    /**
     * True while a controlled store holds the submitted transaction.
     */
    readonly pending: Signal<boolean>;
    /**
     * Relationship types a dependency can use.
     */
    readonly relationships: readonly GanttDependencyRecord['type'][];
    /**
     * Candidate predecessors in the edited task's project. New links never start or end at a summary, so this list leaves summaries out and is empty while a summary is edited.
     */
    readonly tasks: Signal<readonly GanttReadonly<GanttTaskRecord>[]>;
    /**
     * Resolved root text for field labels and messages.
     */
    readonly text: Signal<Readonly<GanttText>>;
    /**
     * Zone of entered dates: the root display zone when the draft opened.
     */
    readonly zone: Signal<string>;
    /**
     * Chooses which instant the entry at `path` means. Editing that entry clears the choice.
     */
    chooseCivil: (path: string, choice: GanttCivilChoice) => void;
    /**
     * The instants a date entry can mean when its wall time falls in a daylight-saving gap or overlap, earlier first. Empty otherwise. `path` is the draft path, such as `'start'` or `'actual.segments.0.range.end'`.
     */
    civilChoices: (path: string) => readonly { at: GanttInstant; choice: GanttCivilChoice; selected: boolean }[];
    /**
     * Creates the drafted dependency through the root action with the native event, so a synchronous `linkCreate` veto applies. A self link, a summary end or a pair that is already linked resolves null with a field message, and a link the plan rejects, such as a cycle, resolves rejected before `linkCreate` fires. Resolves null when nothing was submitted or the editor moved on.
     */
    create: (event: MouseEvent | KeyboardEvent) => Promise<GanttTransactionResult | null>;
    /**
     * The form field a diagnostic points at, or null.
     */
    fieldOf: (diagnostic: GanttDiagnostic) => GanttFormField | null;
    /**
     * Whether a current issue points at `field`.
     */
    invalid: (field: GanttFormField) => boolean;
    /**
     * Removes a dependency. Resolves null when the editor moved on.
     */
    remove: (record: GanttReadonly<GanttDependencyRecord>) => Promise<GanttTransactionResult | null>;
    /**
     * Sets one new-dependency field.
     */
    set: <K extends 'calendar' | 'predecessor' | 'lagUnit' | 'relationship'>(field: K, value: GanttDependencyFormDraft[K]) => void;
    /**
     * Opens or closes the add-dependency form and clears its issues.
     */
    setAdding: (open: boolean) => void;
    /**
     * Sets the lag entry of the current lag unit.
     */
    setLag: (value: string) => void;
}

/**
 * New dependency draft. The lag keeps one raw entry per unit.
 */
export interface GanttDependencyFormDraft {
    calendar: 'successor' | 'predecessor' | 'project' | `named:${string}`;

    lag: Record<'hours' | 'minutes' | 'percent', string>;

    lagUnit: 'hours' | 'minutes' | 'percent';

    predecessor: string;

    relationship: GanttDependencyRecord['type'];
}

/**
 * All four relationship types with project-qualified endpoints; owned by the successor project.
 */
export interface GanttDependencyRecord {
    externalBoundary?: { at: GanttInstant; endpoint: 'from' | 'to'; provenanceId: GanttId };

    from: GanttTaskRef;

    id: GanttId;

    lag: GanttLag;

    projectId: GanttId;

    to: GanttTaskRef;

    type: 'FS' | 'SS' | 'FF' | 'SF';
}

/**
 * Extensible code with readable path/entity/recovery data; recovery descriptions execute no action.
 */
export interface GanttDiagnostic {
    category: 'structure' | 'schedule' | 'capacity' | 'capability' | 'conflict' | 'format' | 'asset' | 'extension';

    code: string;

    entities: readonly { id: GanttId; kind: string; projectId?: GanttId }[];

    message: string;

    path: string;

    range?: GanttRange;

    recoveries: readonly { action: 'edit' | 'map' | 'omit' | 'inspect' | 'retry' | 'cancel' | 'extension'; id: string; label: string }[];

    severity: 'info' | 'warning' | 'error' | 'fatal';

    source?: { column?: string; file: string; line?: number; row?: number; sheet?: string };
}

/**
 * Persistent readable source, calculation and operation diagnostics.
 */
export interface GanttDiagnostics {
    constructor: () => GanttDiagnostics;
    /**
     * Minimum included diagnostic severity.
     */
    readonly severity: InputSignal<'info' | 'warning' | 'error' | 'fatal'>;
    /**
     * Mounted diagnostics host.
     */
    readonly root: HTMLElement | null;
}

/**
 * Current diagnostics and stable navigation.
 */
export interface GanttDiagnosticsContext {
    readonly diagnostics: Signal<ReadonlyArray<GanttReadonly<GanttDiagnostic>>>;
    /**
     * Accepted snapshot used for calculation diagnostics. Null before a source is accepted.
     */
    readonly snapshot: Signal<GanttReadonly<GanttSnapshot> | null>;

    readonly navigate: (diagnostic: GanttDiagnostic) => GanttResult<void>;
}

/**
 * Native diagnostics content definition.
 */
export interface GanttDiagnosticsDef {
    constructor: () => GanttDiagnosticsDef;
    /**
     * Current typed structural template.
     */
    readonly template: TemplateRef<GanttDiagnosticsTemplateContext>;
    /**
     * Narrows implicit, context and named template fields.
     */
    ngTemplateContextGuard: (_directive: GanttDiagnosticsDef, _context: unknown) => _context is GanttDiagnosticsTemplateContext;
}

/**
 * Mounted diagnostics element.
 */
export interface GanttDiagnosticsHandle {
    readonly root: HTMLElement | null;
}

/**
 * Readable diagnostics with navigation through current public actions.
 */
export interface GanttDiagnosticsPayload {
    diagnostics: readonly GanttDiagnostic[];
    /**
     * Accepted snapshot used for calculation diagnostics. Null before a source is accepted.
     */
    readonly snapshot: GanttReadonly<GanttSnapshot> | null;

    navigate: (diagnostic: GanttDiagnostic) => GanttResult<void>;
}

/**
 * Current readonly diagnostics structural content.
 */
export interface GanttDiagnosticsTemplateContext {
    $implicit: ReadonlySnapshotPayload<GanttDiagnosticsPayload>;

    context: ReadonlySnapshotPayload<GanttDiagnosticsPayload>;

    readonly diagnostics: ReadonlyArray<GanttReadonly<GanttDiagnostic>>;
    /**
     * Accepted snapshot used for calculation diagnostics. Null before a source is accepted.
     */
    readonly snapshot: GanttReadonly<GanttSnapshot> | null;

    readonly navigate: (diagnostic: GanttDiagnostic) => GanttResult<void>;
}

/**
 * Working or continuous elapsed duration. Omitted basis means working at input boundaries.
 */
export interface GanttDuration {
    basis?: 'working' | 'elapsed';

    unit: GanttTimeUnit;

    value: GanttQuantityValue;
}

/**
 * One explicit task draft, retained after rejected transactions.
 */
export interface GanttEditor {
    constructor: () => GanttEditor;
    /**
     * Explicit nonnull task controls the open editor; null follows the session.
     */
    readonly task: InputSignal<GanttTaskRef | null>;
    /**
     * Focus the first available native editor control.
     */
    focus: () => GanttResult<void>;
}

/**
 * Current editor draft and stable draft methods.
 */
export interface GanttEditorContext {
    readonly diagnostics: Signal<ReadonlyArray<GanttReadonly<GanttDiagnostic>>>;

    readonly draft: Signal<GanttReadonly<GanttTaskRecord>>;

    readonly task: Signal<GanttReadonly<GanttTaskRecord>>;

    readonly cancel: () => void;

    readonly setDraft: (value: GanttTaskRecord) => GanttResult<void>;

    readonly setName: (value: string) => void;
    /**
     * Validates and saves the draft. With a controlled Store it resolves after the host accepts or rejects the save, not when the pending receipt arrives. A committed save closes the editor; a rejected one keeps the draft for correction. Moving the editor to another task while it waits resolves it stale.
     */
    readonly submit: () => Promise<GanttTransactionResult>;
}

/**
 * Native editor content definition.
 */
export interface GanttEditorDef {
    constructor: () => GanttEditorDef;
    /**
     * Primary structural selector.
     */
    readonly pGanttEditorDef: InputSignal<'name' | 'dates' | 'effort' | 'dependencies' | 'assignments' | 'actuals' | 'constraints' | '' | null>;
    /**
     * Current typed structural template.
     */
    readonly template: TemplateRef<GanttEditorTemplateContext>;
    /**
     * Narrows implicit, context and named template fields.
     */
    ngTemplateContextGuard: (_directive: GanttEditorDef, _context: unknown) => _context is GanttEditorTemplateContext;
}

/**
 * Focus entry for the mounted editor.
 */
export interface GanttEditorHandle {
    focus: () => GanttResult<void>;
}

/**
 * Explicit editor draft; rejected fields remain available for correction.
 */
export interface GanttEditorPayload {
    diagnostics: readonly GanttDiagnostic[];

    draft: GanttTaskRecord;

    task: GanttTaskRecord;

    cancel: () => void;

    setDraft: (value: GanttTaskRecord) => GanttResult<void>;

    setName: (value: string) => void;
    /**
     * Validates and saves the draft. With a controlled Store it resolves after the host accepts or rejects the save, not when the pending receipt arrives. A committed save closes the editor; a rejected one keeps the draft for correction. Moving the editor to another task while it waits resolves it stale.
     */
    submit: () => Promise<GanttTransactionResult>;
}

/**
 * Current readonly editor structural content.
 */
export interface GanttEditorTemplateContext {
    $implicit: GanttReadonly<GanttEditorPayload>;

    context: GanttReadonly<GanttEditorPayload>;

    readonly diagnostics: ReadonlyArray<GanttReadonly<GanttDiagnostic>>;

    readonly draft: GanttReadonly<GanttTaskRecord>;

    readonly task: GanttReadonly<GanttTaskRecord>;

    readonly cancel: () => void;

    readonly setDraft: (value: GanttTaskRecord) => GanttResult<void>;

    readonly setName: (value: string) => void;
    /**
     * Validates and saves the draft. With a controlled Store it resolves after the host accepts or rejects the save, not when the pending receipt arrives. A committed save closes the editor; a rejected one keeps the draft for correction. Moving the editor to another task while it waits resolves it stale.
     */
    readonly submit: () => Promise<GanttTransactionResult>;
}

/**
 * Caller-owned execution lifetime; stores never dispose a supplied executor.
 */
export interface GanttExecutor {
    dispose: () => void;

    run: (request: GanttCalculationRequest, signal: AbortSignal) => Promise<GanttResult<GanttSchedule>>;
}

/**
 * Immutable root-local accepted data and resolved portable choices; never contains framework content.
 */
export interface GanttExportContext {
    bindings: {
        cells: readonly { columnId: string; representationId: string | null }[];
        headers?: readonly ('grid' | 'timeline')[];
        resources: readonly { kind: GanttResourceRecord['kind']; representationId: string | null }[];
        taskbars: readonly { kind: GanttTaskRecord['kind']; representationId: string | null }[];
    };

    columns: readonly GanttColumn[];

    configuredColumns: readonly GanttColumn[];

    projection: GanttProjection;

    selection: readonly GanttTaskRef[];

    snapshot: GanttReadonly<GanttSnapshot>;

    viewport: GanttExportViewport | null;
}

/**
 * Portable scene nodes; text y is its baseline, while rectangles and images use their upper-left corner. No DOM or executable content is stored in a node.
 */
export type GanttExportNode =
    | { color: string; fontId: string; fontSize: number; kind: 'text'; text: string; x: number; y: number }
    | { fill: string; height: number; kind: 'rect'; width: number; x: number; y: number }
    | { d: string; kind: 'path'; stroke: string; strokeWidth: number }
    | { assetId: string; height: number; kind: 'image'; width: number; x: number; y: number };

/**
 * Detached visual-output options. Project scope includes every authored row, independently of mounted or expanded content.
 */
export interface GanttExportOptions {
    /**
     * Explicit IDs from preflight of the same captured revision/options; blocking losses cannot be accepted away.
     */
    acceptedLossIds?: readonly string[];
    /**
     * Defaults to false. Explicitly permits a labeled conflicted report; incomplete/unsupported schedules still fail.
     */
    allowDiagnosticPlan?: boolean;
    /**
     * Explicit local raster bytes; no implicit URL loading.
     */
    assets?: readonly GanttAssetSource[];
    /**
     * Output background; PDF defaults to white. This PDF profile accepts opaque #RGB/#RRGGBB and basic named colors.
     */
    background?: string;
    /**
     * Existing baseline IDs to draw; defaults to empty.
     */
    baselines?: readonly GanttId[];
    /**
     * Schedule columns default to Name 240 px and Start/Finish/Duration 160 px each. Resource and assignment reports have four report-specific defaults. A root source supplies omitted schedule columns. Explicit empty columns hide the grid. Width and minWidth are positive finite pixels.
     */
    columns?: readonly GanttColumn[];
    /**
     * Explicit separate representation IDs for taskbars, named columns and resource content. Unknown or duplicate bindings fail.
     */
    content?: { cells?: readonly { columnId: string; representationId: string }[]; resource?: string; taskbar?: string };
    /**
     * Grid placement; defaults to ltr, independently of time direction.
     */
    direction?: 'ltr' | 'rtl';
    /**
     * Positive integer target for horizontal fit. Computes a scale while repeating the grid on each page.
     */
    fitWidthPages?: number;
    /**
     * Explicit static TrueType fonts with Unicode cmap and permitted embedding; no platform font lookup.
     */
    fonts?: readonly GanttFontSource[];
    /**
     * Required visual-output format.
     */
    format: 'svg' | 'png' | 'jpeg' | 'pdf';
    /**
     * Raster JPEG quality in (0, 1]; defaults to 0.92.
     */
    jpegQuality?: number;
    /**
     * Formatting locale; defaults to en-US.
     */
    locale?: string;
    /**
     * Nonnegative finite millimeters at each edge; defaults to 12 on all four edges.
     */
    marginsMm?: { bottom: number; left: number; right: number; top: number };
    /**
     * Positive safe-integer page limit; defaults to 10,000. Exceeded estimates fail without partial output.
     */
    maxPages?: number;
    /**
     * Positive safe-integer raster pixels for the complete vertical page strip; defaults to 67,108,864.
     */
    maxRasterPixels?: number;
    /**
     * Defaults to disabled. An allow-list never authorizes implicit font/project fetches.
     */
    network?: { kind: 'disabled' } | { kind: 'allow-list'; urls: readonly string[] };
    /**
     * Runtime progress observer, excluded from serialized output.
     */
    onProgress?: (progress: { completed: number; stage: string; total?: number }) => void;
    /**
     * Page orientation; defaults to landscape.
     */
    orientation?: 'portrait' | 'landscape';
    /**
     * Page size; defaults to a4.
     */
    paper?: 'a4' | 'letter';
    /**
     * Positive finite raster ratio; defaults to 1.
     */
    pixelRatio?: number;
    /**
     * Report projection; defaults to schedule. Resource and assignment reports use accepted effort data.
     */
    report?: 'schedule' | 'resources' | 'assignments';
    /**
     * Application-owned portable providers retained until settlement; nodes use absolute CSS-pixel coordinates and nonnegative sizes.
     */
    representations?: readonly GanttExportRepresentation[];
    /**
     * Separate portable resource/load providers; defaults to empty.
     */
    resourceRepresentations?: readonly GanttResourceExportRepresentation[];
    /**
     * Positive finite row height in CSS pixels before scale; defaults to 36.
     */
    rowHeight?: number;
    /**
     * Positive finite layout scale; defaults to 1. Cannot be combined with fitWidthPages.
     */
    scale?: number;
    /**
     * Defaults to the sole project. Detached jobs never infer a root registry.
     */
    scope?:
        | { kind: 'project'; projectId: GanttId }
        | { kind: 'filtered'; projection: GanttProjection }
        | { kind: 'selection'; tasks: readonly GanttTaskRef[] }
        | { kind: 'viewport'; sessionSnapshot: GanttExportViewport | null }
        | { kind: 'range'; projectId: GanttId; range: GanttRange };
    /**
     * Caller-owned cancellation signal. Cancellation never returns a partial complete artifact.
     */
    signal?: AbortSignal;
    /**
     * Positive finite daily timeline-cell width in CSS pixels before scale; defaults to 40.
     */
    timeCellWidth?: number;
    /**
     * Time-axis placement; defaults to forward and never changes authored dates.
     */
    timeDirection?: 'forward' | 'reverse';
    /**
     * Required display timezone; never inferred from the host or project.
     */
    zone: string;
}

/**
 * Revision-bound output estimate. Row ranges are zero-based, end-exclusive; time ranges are ISO instants.
 */
export interface GanttExportPlan {
    context: GanttVersionContext;

    diagnostics: readonly GanttDiagnostic[];

    estimatedBytes: number;

    losses: GanttImportCandidate['losses'];

    pages: readonly { continuations: readonly { dependencyId: GanttId; pages: readonly number[] }[]; index: number; rowRange: { end: number; start: number }; timeRange: GanttRange }[];
}

/**
 * Caller-owned portable content provider, available until the job settles.
 */
export interface GanttExportRepresentation {
    id: string;

    render: (payload: GanttReadonly<{ box: { height: number; width: number; x: number; y: number }; column?: GanttColumn; schedule: GanttTaskSchedule | null; task: GanttTaskRecord }>) => GanttResult<readonly GanttExportNode[]>;
}

/**
 * Measured logical viewport, independent of mounted content and overscan.
 */
export interface GanttExportViewport {
    range: GanttRange;

    tasks: readonly GanttTaskRef[];
}

/**
 * Versioned, namespaced inert extension. Preservation does not enable calculation support.
 */
export interface GanttExtensionRecord {
    data: GanttJson;

    namespace: string;

    requiredForCalculation: boolean;

    version: number;
}

/**
 * Typed external-to-local identity mapping; string and integer external IDs remain distinct.
 */
export interface GanttExternalId {
    entity: 'project' | 'task' | 'dependency' | 'calendar' | 'resource' | 'assignment' | 'baseline';

    externalId: { kind: 'string'; value: string } | { kind: 'integer'; value: string };

    fileId: string;

    localId: GanttId;

    projectId?: GanttId;

    system: string;
}

/**
 * Complete-project view filter; unsupported extensions preserve the prior projection.
 */
export type GanttFilter =
    | { columnId: string; kind: 'condition'; operator: 'eq' | 'neq' | 'contains' | 'lt' | 'lte' | 'gt' | 'gte' | 'is-empty'; value?: GanttJson }
    | { children: readonly GanttFilter[]; kind: 'and' | 'or' }
    | { kind: 'extension'; value: GanttExtensionRecord };

/**
 * Explicit font bytes and embedding rights for detached output.
 */
export interface GanttFontSource {
    bytes: Uint8Array;

    embedding: 'permitted' | 'restricted';

    family: string;

    id: string;

    style: 'normal' | 'italic';

    weight: number;
}

/**
 * Shared submission state of the Gantt form models. Extend a concrete model inside a Gantt root.
 */
export interface GanttFormModel {
    constructor: () => GanttFormModel;
    /**
     * True from a submission until its terminal outcome.
     */
    readonly busy: Signal<boolean>;
    /**
     * True when the form can submit: not busy, and the root allows edits.
     */
    readonly enabled: Signal<boolean>;
    /**
     * Unique id for the element that lists `messages`.
     */
    readonly errorId: string;
    /**
     * Diagnostics of the last submission or field check. They reset when the root actions change.
     */
    readonly issues: Signal<readonly GanttDiagnostic[]>;
    /**
     * Readable messages for `issues`, built from the root text.
     */
    readonly messages: Signal<readonly string[]>;
    /**
     * True while a controlled store holds the submitted transaction.
     */
    readonly pending: Signal<boolean>;
    /**
     * Resolved root text for field labels and messages.
     */
    readonly text: Signal<Readonly<GanttText>>;
    /**
     * Zone of entered dates: the root display zone when the draft opened.
     */
    readonly zone: Signal<GanttZone>;
    /**
     * Chooses which instant the entry at `path` means. Editing that entry clears the choice.
     */
    chooseCivil: (path: string, choice: GanttCivilChoice) => void;
    /**
     * The instants a date entry can mean when its wall time falls in a daylight-saving gap or overlap, earlier first. Empty otherwise. `path` is the draft path, such as `'start'` or `'actual.segments.0.range.end'`.
     */
    civilChoices: (path: string) => readonly { at: GanttInstant; choice: GanttCivilChoice; selected: boolean }[];
    /**
     * The form field a diagnostic points at, or null.
     */
    fieldOf: (diagnostic: GanttDiagnostic) => GanttFormField | null;
    /**
     * Whether a current issue points at `field`.
     */
    invalid: (field: GanttFormField) => boolean;
}

/**
 * Readonly native treegrid over the accepted store schedule.
 */
export interface GanttGrid {
    constructor: () => GanttGrid;
    /**
     * Accessible grid name.
     */
    readonly label: InputSignal<string | undefined>;
    /**
     * Focus the mounted treegrid.
     */
    focus: () => GanttResult<void>;
}

/**
 * Logical focus entry for the task grid.
 */
export interface GanttGridHandle {
    focus: () => GanttResult<void>;
}

/**
 * Current header content.
 */
export interface GanttHeaderContext {
    readonly actions: GanttActions;

    readonly column: Signal<GanttReadonly<GanttColumn> | null>;

    readonly label: Signal<string>;

    readonly range: Signal<GanttReadonly<GanttRange> | null>;

    readonly region: Signal<'grid' | 'timeline'>;
}

/**
 * Native header content definition.
 */
export interface GanttHeaderDef {
    constructor: () => GanttHeaderDef;
    /**
     * Primary structural selector.
     */
    readonly pGanttHeaderDef: InputSignal<'grid' | 'timeline'>;
    /**
     * Current typed structural template.
     */
    readonly template: TemplateRef<GanttHeaderTemplateContext>;
    /**
     * Narrows implicit, context and named template fields.
     */
    ngTemplateContextGuard: (_directive: GanttHeaderDef, _context: unknown) => _context is GanttHeaderTemplateContext;
}

/**
 * Grid or timeline header with its optional column or time range.
 */
export interface GanttHeaderPayload {
    actions: GanttActions;

    column: GanttColumn | null;

    label: string;

    range: GanttRange | null;

    region: 'grid' | 'timeline';
}

/**
 * Current readonly header structural content.
 */
export interface GanttHeaderTemplateContext {
    $implicit: GanttReadonly<GanttHeaderPayload>;

    readonly actions: GanttReadonly<GanttActions>;

    readonly column: GanttReadonly<GanttColumn> | null;

    context: GanttReadonly<GanttHeaderPayload>;

    readonly label: string;

    readonly range: GanttReadonly<GanttRange> | null;

    readonly region: 'grid' | 'timeline';
}

/**
 * Civil load buckets from one complete accepted revision, with capacity and textual drilldown.
 */
export interface GanttHistogram {
    constructor: () => GanttHistogram;
    /**
     * Civil bucket scale.
     */
    readonly bucket: InputSignal<'day' | 'week' | 'month'>;
    /**
     * Positive report range.
     */
    readonly range: InputSignal<GanttRange>;
    /**
     * Omitted means all work resources; an empty list remains empty.
     */
    readonly resources: InputSignal<readonly GanttResourceRef[] | undefined>;
    /**
     * Explicit display zone for civil bucket boundaries.
     */
    readonly zone: InputSignal<string>;
    /**
     * Mounted histogram element.
     */
    readonly root: HTMLElement | null;
}

/**
 * Mounted histogram host.
 */
export interface GanttHistogramHandle {
    readonly root: HTMLElement | null;
}

/**
 * Detached validated import candidate. Parsing never changes a store; every nonexact loss requires explicit review and blocked losses cannot be waived.
 */
export interface GanttImportCandidate {
    readonly diagnostics: readonly GanttDiagnostic[];

    readonly idMap: readonly GanttExternalId[];

    readonly losses: readonly { disposition: 'exact' | 'converted' | 'opaque' | 'omitted' | 'blocked'; entities: readonly { id: GanttId; kind: string; projectId?: GanttId }[]; id: string; message: string; path: string }[];

    readonly model: GanttReadonly<GanttModel>;

    readonly profile: string;
    /**
     * Returns an atomic same-document replacement after loss review. A different document requires deliberate source replacement. Existing actual facts remain protected. Independent of the settled parser signal.
     */
    toCommands: (options: { acceptedLossIds: readonly string[] }) => GanttResult<readonly GanttCommand[]>;
}

/**
 * Preserved native source for read-only inspection, without an editable model.
 */
export interface GanttInspection {
    /**
     * Recognized numeric source version, or null when no safe version can be read.
     */
    detectedVersion: { major: number; minor: number } | null;

    diagnostics: readonly GanttDiagnostic[];
    /**
     * Inspection never grants editing, transaction or calculation capabilities.
     */
    editable: false;
    /**
     * A defensive copy of the exact original UTF-8 source bytes on each read.
     */
    sourceBytes: Uint8Array;
    /**
     * Readable identifiers and counts only, without a supported-model claim.
     */
    summary: { id?: string; name?: string; projectCount: number; taskCount: number };
}

/**
 * Signed duration lag or signed predecessor-working-duration ratio; lead is negative.
 */
export type GanttLag =
    { calendar: GanttLagCalendar; kind: 'duration'; sign: 1 | -1; value: GanttDuration } | { basis: 'predecessor-working-duration'; calendar: GanttLagCalendar; kind: 'ratio'; ratio: GanttDecimal } | { kind: 'extension'; value: GanttExtensionRecord };

/**
 * Explicit working-lag calendar policy retained even for elapsed lag.
 */
export type GanttLagCalendar = { kind: 'successor' | 'predecessor' | 'project' } | { calendarId: GanttId; kind: 'named' };

/**
 * Recorded delay/split provenance and before/after data. Preservation does not replay leveling.
 */
export interface GanttLevelingDecision {
    after: GanttTaskBounds;

    afterSegments: readonly GanttSegment[];

    assignment?: GanttAssignmentRef;

    before: GanttTaskBounds;

    beforeSegments: readonly GanttSegment[];

    delay?: GanttDuration;

    delaySign?: 1 | -1;

    extension?: GanttExtensionRecord;

    id: GanttId;

    kind: 'delay' | 'split' | 'extension';

    protectedActualSegmentIds: readonly GanttId[];

    provider: { id: string; version: string };

    source: GanttVersionContext;

    state: 'recorded' | 'applied' | 'stale';

    task: GanttTaskRef;
}

/**
 * Reserved V2 leveling policy with exact public quantities and immutable protected-work semantics.
 */
export interface GanttLevelingInput {
    allowedDelay: GanttDuration;

    capacityTolerance: GanttDecimal;

    context: GanttCalculationContext;

    direction: 'forward' | 'backward';

    horizon: GanttRange;

    order: readonly ('priority-desc' | 'direction-bound' | 'sibling-order' | 'stable-id')[];

    protect: { actuals: true; fixedDates: boolean; lockedSegments: true; manual: boolean };

    resolution: GanttDuration;

    resources: readonly GanttResourceRef[];

    split: { enabled: boolean; minimum: GanttDuration };

    tasks: readonly GanttTaskRef[];
}

/**
 * Caller-owned V2 provider. Reads snapshot/signal until settlement; never mutates or commits a store.
 */
export interface GanttLevelingProvider {
    id: string;

    version: string;
    /**
     * Reads immutable data until settlement or abort; returns data without committing or applying it.
     */
    calculate: (input: GanttReadonly<GanttLevelingInput>, snapshot: GanttReadonly<GanttSnapshot>, signal: AbortSignal) => Promise<GanttResult<GanttLevelingResult>>;
}

/**
 * Reserved provider result echoing request and complete calculation context, with explicit completeness.
 */
export interface GanttLevelingResult {
    blocked: readonly { range: GanttRange; reason: string; resource: GanttResourceRef; task: GanttTaskRef }[];

    complete: boolean;

    context: GanttCalculationContext;

    decisions: readonly GanttLevelingDecision[];

    diagnostics: readonly GanttDiagnostic[];

    input: GanttLevelingInput;

    requestId: string;
}

/**
 * Runtime link candidate. Synchronous preventDefault cancels only its default transaction.
 */
export interface GanttLinkCreateEvent {
    context: GanttVersionContext;

    defaultPrevented: boolean;

    dependency: GanttReadonly<GanttDependencyRecord>;

    jsEvent: MouseEvent | PointerEvent | KeyboardEvent;

    view: GanttView;

    preventDefault: () => void;
}

/**
 * Notification for an existing dependency, without a return-value veto.
 */
export interface GanttLinkInteractionEvent {
    dependency: GanttReadonly<GanttDependencyRecord>;

    el: HTMLElement | null;

    jsEvent: MouseEvent | PointerEvent | KeyboardEvent;

    view: GanttView;
}

/**
 * Revision-bound effort demand and capacity, with explicit partial coverage.
 */
export interface GanttLoadResult {
    bucket: 'day' | 'week' | 'month';

    buckets: readonly { capacity: GanttWork; demand: GanttWork; overloads: readonly GanttRange[]; peakUnits: GanttDecimal; range: GanttRange; resource: GanttResourceRef }[];

    context: GanttCalculationContext;

    diagnostics: readonly GanttDiagnostic[];

    status: 'complete' | 'partial';

    zone: string;
}

/**
 * Civil shift from HH:mm:ss[.SSS] to end on the same or following date, at most 24 hours.
 */
export interface GanttLocalShift {
    end: string;

    endDay: 0 | 1;

    start: string;
}

/**
 * Nonnegative exact material amount with its declared physical unit.
 */
export interface GanttMaterial {
    quantity: GanttDecimal;

    unit: string;
}

/**
 * Convenience input for createGanttModel; the returned document always has every canonical collection.
 */
export type GanttModelInput = Partial<Omit<GanttModel, keyof GanttAuthoredState>> &
    Partial<Omit<GanttAuthoredState, 'projects' | 'tasks' | 'calendars'>> & { calendars?: readonly GanttCalendarInput[]; projects: readonly GanttProjectInput[]; tasks?: readonly GanttTaskInput[] };

/**
 * Imports task, resource, and assignment views and their template directives.
 */
export interface GanttModule {
    constructor: () => GanttModule;
}

/**
 * Nonnegative exact amount in the document reporting currency; absence never implies zero.
 */
export interface GanttMoney {
    amount: GanttDecimal;

    currency: string;
}

/**
 * Explicit scalar custom-field mapping. Formulas and lookup execution are unsupported.
 */
export interface GanttMspdiFieldMap {
    field: GanttCustomField;

    fieldId: string;
}

/**
 * Bounded detached MSPDI import with explicit project-local date interpretation.
 */
export interface GanttMspdiImportOptions {
    datePolicy: 'project-local';
    /**
     * Positive finite parse/mapping deadline; defaults to 60,000 milliseconds.
     */
    deadlineMs?: number;

    fields?: readonly GanttMspdiFieldMap[];
    /**
     * Maximum nesting depth; defaults to 64.
     */
    maxDepth?: number;
    /**
     * Maximum combined extension JSON bytes; defaults to 8 MiB.
     */
    maxExtensionBytes?: number;
    /**
     * Maximum total records; defaults to 1,000,000.
     */
    maxRecords?: number;
    /**
     * Maximum UTF-8 source bytes; defaults to 64 MiB.
     */
    maxSourceBytes?: number;
    /**
     * Receives bounded parsing/mapping progress without changing a live store.
     */
    onProgress?: (progress: { completed: number; stage: string; total?: number }) => void;

    profile: typeof GANTT_MSPDI_PROFILE;
    /**
     * Caller-owned cancellation signal, used only while this operation runs.
     */
    signal?: AbortSignal;

    sourceId?: string;

    sourceZone: string;

    target?: { documentId: GanttId; externalIds: readonly GanttExternalId[] };
}

/**
 * Transaction source metadata; it does not replace revision or instance validation.
 */
export interface GanttOrigin {
    actorId?: string;

    kind: 'user' | 'api' | 'import' | 'remote' | 'undo' | 'redo' | 'extension';

    sourceId?: string;
}

/**
 * Explicit typed TSV column. Quantities use a declared unit; dates require authored intent.
 */
export type GanttPasteColumn = { field: 'name' | 'active' | 'physicalCompletion' } | { field: 'duration' | 'work'; unit: GanttTimeUnit } | { field: 'start' | 'finish'; intent: 'bound' | 'manual' } | { field: 'custom'; fieldId: string };

/**
 * One paste target and explicit external-link/formula policy.
 */
export interface GanttPasteOptions {
    columns?: readonly GanttPasteColumn[];

    externalLinks?: 'reject' | 'omit' | 'map';

    externalTaskMap?: readonly { from: GanttTaskRef; to: GanttTaskRef }[];

    formulaPolicy?: 'escape' | 'reject' | 'raw';

    id?: string;

    parentId?: string | null;

    projectId: string;

    target?: readonly GanttTaskRef[];
}

/**
 * Caller closes the prepared print lifetime after the dialog or owner ends.
 */
export interface GanttPreparedPrint {
    close: () => void;

    print: () => GanttResult<void>;
}

/**
 * Revision-bound preview; committing rechecks its complete source context.
 */
export interface GanttPreview {
    cancel: () => void;

    commit: () => Promise<GanttTransactionResult>;

    getProposal: () => GanttReadonly<GanttProposal>;
}

/**
 * Factory project input with optional direction, calendar and individual settings defaults.
 */
export type GanttProjectInput = Omit<GanttProjectRecord, 'direction' | 'calendarId' | 'settings'> & { calendarId?: GanttId; direction?: GanttProjectRecord['direction']; settings?: Partial<GanttProjectSettings> };

/**
 * Runtime-only projection; never changes authored order or scheduling scope.
 */
export interface GanttProjection {
    columns: readonly { hidden?: boolean; id: string; locked?: boolean; order: number; width?: number }[];

    filter?: GanttFilter;

    groupBy: readonly string[];

    search: string;

    sort: readonly { columnId: string; direction: 'asc' | 'desc' }[];
}

/**
 * Stable project identity, direction, required anchor and explicit calendar/conversion context.
 */
export interface GanttProjectRecord {
    /**
     * Optional start bound needed for complete backward slack analysis.
     */
    analysisStart?: GanttInstant;
    /**
     * Start bound for forward scheduling; finish bound for backward scheduling.
     */
    anchor: GanttInstant;

    businessId?: string;

    calendarId: GanttId;

    direction: 'forward' | 'backward';

    id: GanttId;

    name: string;

    settings: GanttProjectSettings;

    statusDate?: GanttInstant;

    target?: { at: GanttInstant; binding: 'soft' | 'hard' };

    zone: GanttZone;
}

/**
 * Scheduling policies and future-entry conversions. Changes never reinterpret stored canonical quantities.
 */
export interface GanttProjectSettings {
    defaultEffortMode: 'fixed-duration' | 'fixed-work' | 'fixed-units';

    defaultTaskMode: 'auto' | 'manual';
    /**
     * Finite search envelope containing the anchor. An omitted factory input is derived.
     */
    horizon: GanttRange;
    /**
     * Positive exact hours used to normalize newly entered working days; default 8.
     */
    hoursPerDay: GanttDecimal;
    /**
     * Optional captured month conversion; the factory invents no monthly value.
     */
    hoursPerMonth?: GanttDecimal;
    /**
     * Positive exact hours used to normalize newly entered working weeks; default 40.
     */
    hoursPerWeek: GanttDecimal;

    lagCalendar: 'successor' | 'predecessor' | 'project';

    participation: 'independent' | 'crew';
    /**
     * How a summary without its own completion shows progress. 'duration-weighted', the factory default, rolls up its leaf tasks' completion by working duration. 'none' shows 0. A summary's own completion always wins.
     */
    physicalRollup: 'none' | 'duration-weighted';

    resourceCalendars: 'intersect' | 'bypass';
    /**
     * Host Intl defaults to host-unspecified/unpinned; no timezone version is inferred.
     */
    timezoneRules: { pinned: boolean; provider: string; version: string };
}

/**
 * Tentative candidate and calculated changes; committed state stays unchanged until acceptance.
 */
export interface GanttProposal {
    candidate: GanttReadonly<GanttModel>;

    changes: readonly GanttChange[];

    diagnostics: readonly GanttDiagnostic[];

    epoch: number;

    instanceId: string;

    schedule: GanttReadonly<GanttSchedule>;

    transaction: GanttReadonly<GanttTransaction>;
}

/**
 * The synchronous policy hook can open the rich tentative proposal during the call.
 */
export interface GanttProposalReview {
    readonly readProposal: () => GanttReadonly<GanttProposal>;
}

/**
 * Host-supplied authorship, import or migration lineage, distinct from local edit authority.
 */
export interface GanttProvenance {
    actorId?: string;

    at: GanttInstant;

    extension?: GanttExtensionRecord;

    id: GanttId;

    kind: 'author' | 'import' | 'migration' | 'snapshot' | 'extension';

    note?: string;

    parentId?: GanttId;

    profile?: string;

    sourceDocumentId?: GanttId;

    sourceRevision?: number;
}

/**
 * Current Store metadata. Each actual publication has its own identity, even at the same edit revision.
 */
export interface GanttPublication {
    readonly canRedo: boolean;

    readonly canUndo: boolean;

    readonly diagnostics: GanttReadonly<GanttSnapshot['diagnostics']>;

    readonly dirty: boolean;

    readonly ref: GanttPublicationRef;

    readonly status: GanttSnapshot['status'];
}

/**
 * Identity of one publication within a Store instance, including its authored authority.
 */
export interface GanttPublicationRef {
    readonly context: GanttReadonly<GanttVersionContext>;

    readonly epoch: number;

    readonly id: string;

    readonly instanceId: string;
}

/**
 * A quantity expressed in a display unit as an exact decimal, without locale formatting.
 */
export interface GanttQuantityDisplay {
    /**
     * Present for durations.
     */
    basis?: 'working' | 'elapsed';
    /**
     * Display unit of `value`.
     */
    unit: GanttTimeUnit;
    /**
     * Exact base-10 decimal in `unit`, rounded to maximumFractionDigits. No grouping separators.
     */
    value: GanttDecimal;
}

/**
 * A duration or work entry as the user typed it. `value` is raw text and may be invalid until save.
 */
export interface GanttQuantityDraft {
    basis: 'working' | 'elapsed';

    unit: GanttTimeUnit;

    value: string;
}

/**
 * Options for turning a duration or work quantity into display text.
 */
export interface GanttQuantityFormatOptions {
    /**
     * BCP 47 locale for the number. Default 'en-US'.
     */
    locale?: string;
    /**
     * Largest number of fraction digits kept, an integer from 0 to 9. Rounds half away from zero. Default 3.
     */
    maximumFractionDigits?: number;
    /**
     * Working-time conversions for 'day' and 'week'. Default { hoursPerDay: '8', hoursPerWeek: '40' }. Elapsed durations always use 24-hour days and 168-hour weeks.
     */
    settings?: Pick<GanttProjectSettings, 'hoursPerDay' | 'hoursPerWeek'>;
    /**
     * Supplies the unit words. Default ENGLISH_GANTT_TEXT.
     */
    text?: Pick<GanttText, 'formatTaskDuration'>;
    /**
     * Display unit. Default 'hour'.
     */
    unit?: GanttTimeUnit;
}

/**
 * Half-open instant range with end strictly after start.
 */
export interface GanttRange {
    end: GanttInstant;

    start: GanttInstant;
}

/**
 * Effective resource rate identities with positive work/material denominators and recorded currency.
 */
export interface GanttRateTable {
    id: GanttId;

    name: string;

    rates: readonly {
        id: GanttId;
        overtime?: { per: GanttWork; price: GanttMoney };
        perUse?: GanttMoney;
        range: GanttRange;
        standard: { per: { kind: 'work'; work: GanttWork } | { kind: 'material'; quantity: GanttDecimal; unit: string }; price: GanttMoney };
    }[];

    resource: GanttResourceRef;
}

/**
 * Emitted only for a complete, current accepted schedule.
 */
export interface GanttReadyEvent {
    context: GanttCalculationContext;

    status: 'ready';
}

/**
 * Collection identity with explicit entity scope, external-ID tuple or extension namespace.
 */
export type GanttRecordKey =
    | { id: GanttId; kind: 'entity'; projectId?: GanttId; scope?: GanttResourceScope }
    | { entity: GanttExternalId['entity']; fileId: string; kind: 'external-id'; localId: GanttId; projectId?: GanttId; system: string }
    | { kind: 'extension'; namespace: string };

/**
 * Reactive content of the nearest resource definition.
 */
export interface GanttResourceContext {
    readonly actions: GanttActions;

    readonly load: Signal<GanttReadonly<GanttLoadResult>>;

    readonly resource: Signal<GanttReadonly<GanttResourceRecord>>;
}

/**
 * Native resource content selected by resource kind, with an optional fallback.
 */
export interface GanttResourceDef {
    constructor: () => GanttResourceDef;
    /**
     * Exact resource kind; omitted, null or empty selects fallback content.
     */
    readonly pGanttResourceDef: InputSignal<GanttResourceRecord['kind'] | '' | null>;
    /**
     * Portable output representation identity.
     */
    readonly pGanttResourceDefExportRepresentationId: InputSignal<string | undefined>;
    /**
     * Current typed resource template.
     */
    readonly template: TemplateRef<GanttResourceTemplateContext>;
    /**
     * Narrows structural resource content.
     */
    ngTemplateContextGuard: (_directive: GanttResourceDef, _context: unknown) => _context is GanttResourceTemplateContext;
}

/**
 * Resource details, capacity and assignment state and commands. Inside `p-gantt-editor` it falls back to the edited task's assignments.
 */
export interface GanttResourceEditorModel {
    constructor: () => GanttResourceEditorModel;
    /**
     * Assignment drafts of the resource.
     */
    readonly assignments: Signal<readonly GanttAssignmentFormDraft[]>;
    /**
     * True from a submission until its terminal outcome.
     */
    readonly busy: Signal<boolean>;
    /**
     * Calendars of the plan. Add your own option for no explicit calendar.
     */
    readonly calendars: Signal<readonly { id: string; name: string }[]>;
    /**
     * Assignment of the edited task chosen to find its resource.
     */
    readonly chosenAssignment: Signal<GanttAssignmentRef | null>;
    /**
     * Resource details and capacity as the user entered them.
     */
    readonly draft: Signal<GanttResourceFormDraft>;
    /**
     * Assignments of the task in the enclosing `p-gantt-editor`. Empty outside an editor.
     */
    readonly editorAssignments: Signal<readonly GanttReadonly<GanttAssignmentRecord>[]>;
    /**
     * True when the form can submit: not busy, and the root allows edits.
     */
    readonly enabled: Signal<boolean>;
    /**
     * Unique id for the element that lists `messages`.
     */
    readonly errorId: string;
    /**
     * Diagnostics of the last submission or field check. They reset when the root actions change.
     */
    readonly issues: Signal<ReadonlyArray<GanttDiagnostic>>;
    /**
     * Readable messages for `issues`, built from the root text.
     */
    readonly messages: Signal<ReadonlyArray<string>>;
    /**
     * Quantity of a new material assignment.
     */
    readonly newQuantity: Signal<string>;
    /**
     * Units of a new work assignment.
     */
    readonly newUnits: Signal<string>;
    /**
     * True while a controlled store holds the submitted transaction.
     */
    readonly pending: Signal<boolean>;
    /**
     * Resource being edited, or undefined.
     */
    readonly record: Signal<GanttReadonly<GanttResourceRecord> | undefined>;
    /**
     * Resource to edit. Inside `p-gantt-editor` it falls back to the resource of the chosen assignment of the edited task.
     */
    readonly resource: InputSignal<GanttResourceRef | undefined>;
    /**
     * Task chosen for a new assignment.
     */
    readonly selectedTask: Signal<GanttTaskRef | null>;
    /**
     * Tasks the resource can be assigned to.
     */
    readonly tasks: Signal<readonly GanttReadonly<GanttTaskRecord>[]>;
    /**
     * Resolved root text for field labels and messages.
     */
    readonly text: Signal<Readonly<GanttText>>;
    /**
     * Time units a work quantity can use.
     */
    readonly units: readonly GanttTimeUnit[];
    /**
     * Zone of entered dates: the root display zone when the resource opened.
     */
    readonly zone: Signal<GanttZone>;
    /**
     * Adds an empty capacity period.
     */
    addCapacity: () => void;
    /**
     * Adds an empty contour or actual period.
     */
    addPeriod: (owner: number, kind: PeriodKind) => void;
    /**
     * Assigns the resource to the selected task. Resolves null when nothing was submitted.
     */
    assign: () => Promise<GanttTransactionResult | null>;
    /**
     * Sets the value or unit of an assignment work quantity.
     */
    assignmentQuantity: <K extends 'value' | 'unit' | 'basis'>(index: number, field: AssignmentQuantity, key: K, value: GanttQuantityDraft[K]) => void;
    /**
     * Sets one field of a capacity period.
     */
    capacityPeriod: (index: number, field: 'start' | 'end' | 'units', value: string) => void;
    /**
     * Chooses an assignment of the edited task to edit its resource.
     */
    chooseAssignment: (ref: GanttAssignmentRef | null) => void;
    /**
     * Chooses which instant the entry at `path` means. Editing that entry clears the choice.
     */
    chooseCivil: (path: string, choice: GanttCivilChoice) => void;
    /**
     * The instants a date entry can mean when its wall time falls in a daylight-saving gap or overlap, earlier first. Empty otherwise. `path` is the draft path, such as `'start'` or `'actual.segments.0.range.end'`.
     */
    civilChoices: (path: string) => readonly { at: GanttInstant; choice: GanttCivilChoice; selected: boolean }[];
    /**
     * Sets one resource field.
     */
    field: <K extends 'calendarId' | 'name' | 'zone' | 'capacity' | 'materialUnit'>(field: K, value: GanttResourceFormDraft[K]) => void;
    /**
     * The form field a diagnostic points at, or null.
     */
    fieldOf: (diagnostic: GanttDiagnostic) => GanttFormField | null;
    /**
     * Whether a current issue points at `field`.
     */
    invalid: (field: GanttFormField) => boolean;
    /**
     * Removes one assignment. Resolves null when nothing was submitted.
     */
    removeAssignment: (index: number) => Promise<GanttTransactionResult | null>;
    /**
     * Removes a capacity period.
     */
    removeCapacity: (index: number) => void;
    /**
     * Removes a contour or actual period.
     */
    removePeriod: (owner: number, kind: PeriodKind, index: number) => void;
    /**
     * Name of a resource, or its id.
     */
    resourceName: (ref: GanttResourceRef) => string;
    /**
     * Saves the resource details and capacity. Resolves null when nothing was submitted.
     */
    save: () => Promise<GanttTransactionResult | null>;
    /**
     * Saves one assignment. Actual changes commit as a correction with the entered reason. Resolves null when nothing was submitted.
     */
    saveAssignment: (index: number) => Promise<GanttTransactionResult | null>;
    /**
     * Chooses the task of a new assignment.
     */
    selectTask: (task: GanttTaskRef | null) => void;
    /**
     * Sets one plain field of an assignment draft.
     */
    setAssignment: <K extends 'units' | 'materialUnit' | 'reason' | 'contour' | 'quantity'>(index: number, field: K, value: GanttAssignmentFormDraft[K]) => void;
    /**
     * Sets the units or quantity of a new assignment.
     */
    setNew: (field: 'units' | 'quantity', value: string) => void;
    /**
     * Sets one field of a contour or actual period. `workUnit` sets the unit of its work.
     */
    setPeriod: (owner: number, kind: PeriodKind, index: number, field: 'start' | 'end' | 'units' | 'work' | 'workUnit' | 'protected', value: string | boolean) => void;
    /**
     * Name of a task, or its id.
     */
    taskName: (task: GanttTaskRef) => string;
}

/**
 * Portable resource provider, separate from task content and retained until settlement.
 */
export interface GanttResourceExportRepresentation {
    id: string;

    render: (payload: GanttReadonly<{ box: { height: number; width: number; x: number; y: number }; load: GanttLoadResult; resource: GanttResourceRecord }>) => GanttResult<readonly GanttExportNode[]>;
}

/**
 * Resource details and capacity draft. Dates are civil strings in the form's zone.
 */
export interface GanttResourceFormDraft {
    calendarId: string;

    capacity: string;

    materialUnit: string;

    name: string;

    periods: { end: string; start: string; units: string }[];

    zone: string;
}

/**
 * Resource view activation notification, separate from authoring and load calculation.
 */
export interface GanttResourceInteractionEvent {
    el: HTMLElement | null;

    jsEvent: MouseEvent | PointerEvent | KeyboardEvent;

    resource: GanttReadonly<GanttResourceRecord>;

    view: GanttView;
}

/**
 * Complete accepted assignments grouped by resource, with shared task selection.
 */
export interface GanttResourcePanel {
    constructor: () => GanttResourcePanel;
    /**
     * Resources or individual assignment rows.
     */
    readonly mode: InputSignal<'resources' | 'assignments'>;
    /**
     * Mounted panel element.
     */
    readonly root: HTMLElement | null;
    /**
     * A callback method that is invoked immediately after the
     * default change detector has checked data-bound properties
     * if at least one has changed, and before the view and content
     * children are checked.
     */
    ngOnChanges: (changes: SimpleChanges) => void;
}

/**
 * Mounted resource panel host.
 */
export interface GanttResourcePanelHandle {
    readonly root: HTMLElement | null;
}

/**
 * Resource content consumes accepted effort reporting without enabling leveling.
 */
export interface GanttResourcePayload {
    actions: GanttActions;

    load: GanttLoadResult;

    resource: GanttResourceRecord;
}

/**
 * Work, material, cost or extension resource. Cost data remains preservation-only in V1.
 */
export interface GanttResourceRecord {
    businessId?: string;

    calendarId?: GanttId;

    capacity?: { defaultUnits: GanttDecimal; periods: readonly GanttCapacityPoint[] };

    extension?: GanttExtensionRecord;

    group?: string;

    id: GanttId;

    kind: 'work' | 'material' | 'cost' | 'extension';

    materialUnit?: string;

    name: string;

    rateTableIds?: readonly GanttId[];

    scope: GanttResourceScope;

    zone?: GanttZone;
}

/**
 * Explicit document or project resource identity; project qualifiers are never dropped.
 */
export type GanttResourceRef = { resourceId: GanttId; scope: 'document' } | { projectId: GanttId; resourceId: GanttId; scope: 'project' };

/**
 * Resource identity scope. Project resources cannot be assigned outside their project.
 */
export type GanttResourceScope = { kind: 'document' } | { kind: 'project'; projectId: GanttId };

/**
 * Current readonly resource structural content.
 */
export interface GanttResourceTemplateContext {
    $implicit: GanttReadonly<GanttResourcePayload>;

    readonly actions: GanttReadonly<GanttActions>;

    context: GanttReadonly<GanttResourcePayload>;

    readonly load: GanttReadonly<GanttLoadResult>;

    readonly resource: GanttReadonly<GanttResourceRecord>;
}

/**
 * Native plan source and view lifetime. Give the host an explicit height.
 */
export interface GanttRoot {
    constructor: () => GanttRoot;
    /**
     * Enables the row action keys on Grid cells while the Gantt is editable: Insert or Ctrl+Enter (Cmd on a Mac) to insert a task, Delete or Backspace to delete, and Alt+Shift+Right or Left to indent or outdent. It never enables them while `readOnly` is true or authoring is unavailable. Defaults to true.
     */
    readonly authoringShortcuts: InputSignal<boolean>;
    /**
     * Selected baseline identities, without a count clamp.
     */
    readonly baselineIds: InputSignal<readonly GanttId[]>;
    /**
     * Grid columns. Omit to use defaultGanttColumns, or pass an empty array to hide all columns. Reused default entries keep automatic header translation. New or copied entries use their own headers.
     */
    readonly columns: InputSignal<readonly GanttColumn[]>;
    /**
     * Scoped authored and scheduled changes from the Store for one accepted transaction, including Undo and Redo.
     */
    readonly commit: OutputEmitterRef<GanttReadonly<GanttCommit>>;
    /**
     * Empty timeline activation.
     */
    readonly dateClick: OutputEmitterRef<GanttDateInteractionEvent>;
    /**
     * Empty timeline double-click.
     */
    readonly dateDblclick: OutputEmitterRef<GanttDateInteractionEvent>;
    /**
     * Layout direction, independent of project scheduling direction.
     */
    readonly direction: InputSignal<'ltr' | 'rtl'>;
    /**
     * Display timezone, defaulting to the selected project's zone.
     */
    readonly displayZone: InputSignal<string | undefined>;
    /**
     * Expanded summary references. When omitted, summaries expand when they first appear.
     */
    readonly expanded: ModelSignal<readonly GanttTaskRef[] | undefined>;
    /**
     * Enables Undo and Redo shortcuts in the Grid, Timeline, and Toolbar. Defaults to true.
     */
    readonly historyShortcuts: InputSignal<boolean>;
    /**
     * Existing dependency activation.
     */
    readonly linkClick: OutputEmitterRef<GanttLinkInteractionEvent>;
    /**
     * Synchronous candidate dependency veto before its default transaction.
     */
    readonly linkCreate: OutputEmitterRef<GanttLinkCreateEvent>;
    /**
     * Existing dependency double-click.
     */
    readonly linkDblclick: OutputEmitterRef<GanttLinkInteractionEvent>;
    /**
     * Locale used for display formatting.
     */
    readonly locale: InputSignal<string>;
    /**
     * Invalid presentation settings or unavailable actions.
     */
    readonly operationError: OutputEmitterRef<readonly GanttDiagnostic[]>;
    /**
     * Nonnegative safe overscan counts, defaulting to 8/4/2.
     */
    readonly overscan: InputSignal<{ columns?: number; rows?: number; timeCells?: number }>;
    /**
     * Existing project to display from the complete model.
     */
    readonly projectId: InputSignal<GanttId>;
    /**
     * Runtime projection, independent of authored scheduling data.
     */
    readonly projection: ModelSignal<GanttProjection>;
    /**
     * Disables authoring while preserving navigation. Defaults to false.
     */
    readonly readOnly: InputSignal<boolean>;
    /**
     * A complete current schedule is usable.
     */
    readonly ready: OutputEmitterRef<GanttReadyEvent>;
    /**
     * Explicit-offset RFC 3339 instant for the timeline marker. Null, undefined and invalid values use the browser clock after render.
     */
    readonly referenceInstant: InputSignal<GanttInstant | null | undefined>;
    /**
     * Activation from an optional resource view.
     */
    readonly resourceClick: OutputEmitterRef<GanttResourceInteractionEvent>;
    /**
     * Positive finite row height in pixels or a task-specific resolver.
     */
    readonly rowHeight: InputSignal<number | ((task: GanttReadonly<GanttTaskRecord>) => number)>;
    /**
     * Independent view selection, with no authored transaction.
     */
    readonly selection: ModelSignal<readonly GanttTaskRef[]>;
    /**
     * Which Grid and Timeline gestures may change the selection. It doesn't restrict `selection` or `actions.select()`. Defaults to `'single'`.
     */
    readonly selectionMode: InputSignal<GanttSelectionMode>;
    /**
     * Render persistent default diagnostics unless a diagnostics part is projected.
     */
    readonly showDefaultDiagnostics: InputSignal<boolean>;
    /**
     * Rejected source transitions preserve the previous valid plan.
     */
    readonly sourceError: OutputEmitterRef<GanttSourceError>;
    /**
     * Application-provided live store, which remains application-owned.
     */
    readonly store: InputSignal<GanttStore | undefined>;
    /**
     * Default paint for matching taskbar templates. Unmatched bars retain native paint and labels.
     */
    readonly taskbarShell: InputSignalWithTransform<GanttTaskbarShell, GanttTaskbarShell | undefined>;
    /**
     * Task activation notification.
     */
    readonly taskClick: OutputEmitterRef<GanttTaskInteractionEvent>;
    /**
     * Task double-click notification.
     */
    readonly taskDblclick: OutputEmitterRef<GanttTaskInteractionEvent>;
    /**
     * Updated task drag preview.
     */
    readonly taskDrag: OutputEmitterRef<GanttTaskGestureEvent>;
    /**
     * Start of a task drag preview.
     */
    readonly taskDragStart: OutputEmitterRef<GanttTaskGestureEvent>;
    /**
     * End of a task drag, including cancellation.
     */
    readonly taskDragStop: OutputEmitterRef<GanttTaskGestureEvent>;
    /**
     * Task pointer entry notification.
     */
    readonly taskMouseenter: OutputEmitterRef<GanttTaskInteractionEvent>;
    /**
     * Task pointer exit notification.
     */
    readonly taskMouseleave: OutputEmitterRef<GanttTaskInteractionEvent>;
    /**
     * Updated task resize preview.
     */
    readonly taskResize: OutputEmitterRef<GanttTaskResizeEvent>;
    /**
     * Start of a task resize preview.
     */
    readonly taskResizeStart: OutputEmitterRef<GanttTaskResizeEvent>;
    /**
     * End of a task resize, including cancellation.
     */
    readonly taskResizeStop: OutputEmitterRef<GanttTaskResizeEvent>;
    /**
     * Runtime text and formatter overrides, independent of saved model data.
     */
    readonly text: InputSignal<GanttTextOverrides>;
    /**
     * Chronology shown along the timeline.
     */
    readonly timeDirection: InputSignal<'forward' | 'reverse'>;
    /**
     * Uses a Worker when an eligible managed value opens. Defaults to true.
     */
    readonly useWorker: InputSignal<boolean>;
    /**
     * Full canonical model. Exactly one of value or store is required.
     */
    readonly value: InputSignal<GanttReadonly<GanttModel> | undefined>;
    /**
     * Current root view, controlled through viewChange when bound.
     */
    readonly view: ModelSignal<GanttView>;
    /**
     * Independent rendering axes; omitted axes default to true.
     */
    readonly virtualization: InputSignal<{ columns?: boolean; rows?: boolean; time?: boolean }>;
    /**
     * Mounted root element.
     */
    readonly root: HTMLElement | null;
    /**
     * Resolve actions for the current view session.
     */
    getActions: () => GanttActions;
    /**
     * Return the cached immutable snapshot of the accepted source.
     */
    getSnapshot: () => GanttReadonly<GanttSnapshot>;
    /**
     * Resolve the currently accepted source.
     */
    getStore: () => GanttStore;
    /**
     * A callback method that is invoked immediately after the
     * default change detector has completed checking all of the directive's
     * content.
     */
    ngAfterContentChecked: () => void;
    /**
     * A callback method that is invoked immediately after the
     * default change detector has checked data-bound properties
     * if at least one has changed, and before the view and content
     * children are checked.
     */
    ngOnChanges: (changes: SimpleChanges) => void;
    /**
     * Emitted by the expanded model.
     */
    readonly expandedChange: readonly GanttTaskRef[] | undefined;
    /**
     * Emitted by the projection model.
     */
    readonly projectionChange: GanttProjection;
    /**
     * Emitted by the selection model.
     */
    readonly selectionChange: readonly GanttTaskRef[];
    /**
     * Emitted by the view model.
     */
    readonly viewChange: GanttView;
}

/**
 * Current owners and immutable state of a mounted Gantt root.
 */
export interface GanttRootHandle {
    readonly root: HTMLElement | null;

    getActions: () => GanttActions;

    getSnapshot: () => GanttReadonly<GanttSnapshot>;

    getStore: () => GanttStore;
}

/**
 * Current root content and session actions, recursively readonly at the definition boundary.
 */
export interface GanttRootPayload {
    actions: GanttActions;
    /**
     * IANA zone used for displayed dates and copied date entry.
     */
    displayZone: GanttZone;
    /**
     * BCP 47 locale for numbers, dates and collation.
     */
    locale: string;

    projection: GanttProjection;

    selection: readonly GanttTaskRef[];

    snapshot: GanttSnapshot;

    store: GanttStore;
    /**
     * Resolved interface text: the root `text` overrides over English.
     */
    text: Readonly<GanttText>;

    view: GanttView;
}

/**
 * Current readonly root structural content.
 */
export interface GanttRootTemplateContext {
    $implicit: GanttReadonly<GanttRootPayload>;

    readonly actions: GanttReadonly<GanttActions>;

    context: GanttReadonly<GanttRootPayload>;
    /**
     * IANA zone used for displayed dates and copied date entry.
     */
    readonly displayZone: string;
    /**
     * BCP 47 locale for numbers, dates and collation.
     */
    readonly locale: string;

    readonly projection: GanttReadonly<GanttProjection>;

    readonly selection: ReadonlyArray<GanttReadonly<GanttTaskRef>>;

    readonly snapshot: GanttReadonly<GanttSnapshot>;

    readonly store: GanttReadonly<GanttStore>;
    /**
     * Resolved interface text: the root `text` overrides over English.
     */
    readonly text: GanttReadonly<Readonly<GanttText>>;

    readonly view: GanttView;
}

/**
 * Exact committed content/context captured for save acknowledgement on the same store lifetime.
 */
export interface GanttSaveCheckpoint {
    context: GanttVersionContext;

    epoch: number;

    id: GanttId;

    instanceId: string;

    model: GanttReadonly<GanttModel>;
}

/**
 * Preserved scenario/version linkage and historical adoption provenance; V1 has no scenario calculator.
 */
export interface GanttScenarioRecord {
    adoption?: { at: GanttInstant; resultRevision: number; source: GanttVersionContext; transactionId: GanttId };

    base: GanttVersionContext;

    id: GanttId;

    name: string;

    parentScenarioId?: GanttId;

    policy: { direction: 'forward' | 'backward'; horizon: GanttRange; projectIds: readonly GanttId[] };

    provenanceIds: readonly GanttId[];

    versionId: GanttId;
}

/**
 * Complete-graph calculation result; status explicitly distinguishes incomplete and unsupported analysis.
 */
export interface GanttSchedule {
    assignments: readonly { assignment: GanttAssignmentRef; periods: readonly { range: GanttRange; units: GanttDecimal; work: GanttWork }[] }[];

    context: GanttCalculationContext;

    dependencies: readonly { dependencyId: GanttId; diagnostics: readonly GanttDiagnostic[]; driving: boolean; projectId: GanttId; status: 'satisfied' | 'violated' | 'unresolved' | 'inactive' }[];

    diagnostics: readonly GanttDiagnostic[];

    overloads: readonly { capacityUnits: GanttDecimal; demandUnits: GanttDecimal; range: GanttRange; resource: GanttResourceRef }[];

    status: 'complete' | 'partial' | 'conflicted' | 'unsupported';

    tasks: readonly GanttTaskSchedule[];
}

/**
 * Exact calculated changes, including ripple, changed overloads, and calculation authority.
 */
export interface GanttScheduledDelta {
    readonly after: GanttScheduleMetadata;

    readonly assignmentOrder: readonly GanttOrderDelta<GanttAssignmentRef>[];

    readonly assignments: readonly GanttRecordDelta<GanttAssignmentRef, GanttSchedule['assignments'][number]>[];

    readonly before: GanttScheduleMetadata | null;

    readonly dependencies: readonly GanttRecordDelta<GanttScheduledDependencyRef, GanttSchedule['dependencies'][number]>[];

    readonly dependencyOrder: readonly GanttOrderDelta<GanttScheduledDependencyRef>[];

    readonly overloads: { readonly after: GanttReadonly<GanttSchedule['overloads']>; readonly before: GanttReadonly<GanttSchedule['overloads']> } | null;

    readonly taskOrder: readonly GanttOrderDelta<GanttTaskRef>[];

    readonly tasks: readonly GanttRecordDelta<GanttTaskRef, GanttSchedule['tasks'][number]>[];
}

/**
 * Stable authored or leveling-origin split. Duration excludes interruptions between segments.
 */
export interface GanttSegment {
    duration: GanttDuration;

    finish?: GanttInstant;

    id: GanttId;

    locked: boolean;

    order: number;

    origin: { kind: 'authored'; reason?: string } | { decisionId: GanttId; kind: 'leveling' };

    start?: GanttInstant;
}

/**
 * Nonnegative duration magnitude and explicit direction. Zero uses positive sign.
 */
export interface GanttSignedDuration {
    sign: 1 | -1;

    value: GanttDuration;
}

/**
 * Nonnegative effort magnitude and explicit direction. Zero uses positive sign.
 */
export interface GanttSignedWork {
    sign: 1 | -1;

    value: GanttWork;
}

/**
 * Cached immutable authored/schedule state with explicit pending, inspection and disposal status.
 */
export interface GanttSnapshot {
    canRedo: boolean;

    canUndo: boolean;

    diagnostics: readonly GanttDiagnostic[];

    dirty: boolean;

    model: GanttReadonly<GanttModel>;

    schedule: GanttReadonly<GanttSchedule> | null;

    status: 'pending' | 'ready' | 'partial' | 'conflicted' | 'inspection' | 'disposed';
}

/**
 * Rejected source transition; the previous accepted source is retained.
 */
export interface GanttSourceError {
    attempted: 'value' | 'store' | 'project' | 'combination';

    code: string;

    diagnostics: readonly GanttDiagnostic[];
}

/**
 * One authored authority with cached immutable snapshots, atomic edits, host acceptance and explicit lifetime.
 */
export interface GanttStore {
    /**
     * Accepts exactly the matching pending candidate at base edit revision plus one, or rejects it.
     */
    acknowledge: (value: GanttAcknowledgement) => GanttTransactionResult;
    /**
     * Marks captured content saved without a commit/history entry; older saves cannot regress it.
     */
    acknowledgeSave: (checkpoint: GanttSaveCheckpoint, hostVersion?: { authority: string; token: string }) => GanttResult<GanttVersionContext>;
    /**
     * Explicitly calculates committed data; newer authority invalidates the result.
     */
    calculate: (options: { signal?: AbortSignal }) => Promise<GanttResult<GanttSchedule>>;
    /**
     * Cancels a matching pending transaction without authored, history or saved-content changes.
     */
    cancel: (transactionId: GanttId) => GanttTransactionResult;
    /**
     * Captures exact committed content for one save within the current instance and epoch.
     */
    createSaveCheckpoint: () => GanttSaveCheckpoint;
    /**
     * Cancels store work, publishes disposed once and releases observers; supplied executors remain caller-owned.
     */
    dispose: () => void;
    /**
     * Reports implemented, unloaded and deferred capabilities without enabling V2 behavior.
     */
    getCapabilities: () => readonly GanttCapability[];
    /**
     * Reads current immutable identity, diagnostics, status and history without opening a full snapshot.
     */
    getPublication: () => GanttPublication;
    /**
     * Returns the same cached reference as getSnapshot for this store lifetime.
     */
    getServerSnapshot: () => GanttReadonly<GanttSnapshot>;
    /**
     * Returns the cached snapshot until a real model, calculation or status publication.
     */
    getSnapshot: () => GanttReadonly<GanttSnapshot>;
    /**
     * Returns immutable authored revision and optional host authority.
     */
    getVersionContext: () => GanttVersionContext;
    /**
     * Calculates a pure candidate handle that expires on cancellation or authority change.
     */
    preview: (transaction: GanttTransaction, options?: { signal?: AbortSignal }) => Promise<GanttResult<GanttPreview>>;
    /**
     * Restores undone content through a new revision and the same acceptance protocol.
     */
    redo: (options: { id: GanttId; origin?: GanttOrigin }) => Promise<GanttTransactionResult>;
    /**
     * Observes publications; the returned unsubscribe function is idempotent.
     */
    subscribe: (listener: () => void) => () => void;
    /**
     * Delivers accepted authored and scheduled deltas after publication observers, including Undo and Redo.
     */
    subscribeCommits: (listener: (commit: GanttReadonly<GanttCommit>) => void) => () => void;
    /**
     * Observes controlled candidates while committed content remains unchanged.
     */
    subscribeProposals: (listener: (proposal: GanttReadonly<GanttProposal>) => void) => () => void;
    /**
     * Validates authoritative replacement, resets history and increments epoch, invalidating pending work.
     */
    synchronize: (options: { expected: { context: GanttVersionContext; epoch: number; instanceId: string }; hostVersion?: { authority: string; token: string }; model: GanttReadonly<GanttModel>; saved: boolean }) => GanttResult<GanttVersionContext>;
    /**
     * Validates and calculates one atomic intent, then commits or awaits controlled acknowledgement.
     */
    transact: (transaction: GanttTransaction, options?: { signal?: AbortSignal }) => Promise<GanttTransactionResult>;
    /**
     * Restores prior authored content through a new revision and the same acceptance protocol.
     */
    undo: (options: { id: GanttId; origin?: GanttOrigin }) => Promise<GanttTransactionResult>;
}

/**
 * Runtime ownership, scope, executor and observer configuration; callbacks are never serialized.
 */
export interface GanttStoreOptions {
    /**
     * Reviews a viable tentative edit synchronously. Only literal true approves it.
     */
    beforeTransaction?: (review: GanttProposalReview) => boolean;

    calculation: { kind: 'project'; projectId: GanttId } | { kind: 'inspect' };

    executor?: GanttExecutor;

    historyLimit?: number;

    hostVersion?: { authority: string; token: string };

    mode?: 'managed' | 'controlled';

    onObserverError?: (error: Error) => void;

    receiptLimit?: number | 'lifetime';
}

/**
 * Current taskbar data, live allocation and root actions.
 */
export interface GanttTaskbarContext {
    readonly accessibleLabel: Signal<string>;

    readonly actions: GanttActions;
    /**
     * Live timed allocation, including active gesture geometry, before viewport clipping.
     */
    readonly layout: Signal<
        GanttReadonly<{
            readonly height: number;
            readonly segments: readonly { readonly progress: number; readonly segmentId: string; readonly start: number; readonly width: number }[];
            readonly timeDirection: 'forward' | 'reverse';
            readonly width: number;
        }>
    >;
    /**
     * Progress from 0 to 100, using physical, duration, then work completion. A summary without its own completion uses `rollupProgress`, or 0 when that is null or the project's `physicalRollup` is 'none'.
     */
    readonly progress: Signal<number>;
    /**
     * Whether the root disables authoring. Task-specific editing rules also apply.
     */
    readonly readOnly: Signal<boolean>;
    /**
     * Unrounded, working-duration-weighted descendant completion. Null for non-summaries or no eligible duration.
     */
    readonly rollupProgress: Signal<number | null>;

    readonly schedule: Signal<GanttReadonly<GanttReadonly<GanttTaskSchedule>> | null>;

    readonly selected: Signal<boolean>;
    /**
     * Accepted snapshot for this rendered task and schedule.
     */
    readonly snapshot: Signal<GanttReadonly<GanttSnapshot>>;

    readonly task: Signal<GanttReadonly<GanttReadonly<GanttTaskRecord>>>;
}

/**
 * Structural taskbar content selected by task kind, with an optional fallback.
 */
export interface GanttTaskbarDef {
    constructor: () => GanttTaskbarDef;
    /**
     * Exact task kind; omitted, null or empty selects fallback content.
     */
    readonly pGanttTaskbarDef: InputSignal<GanttTaskRecord['kind'] | '' | null>;
    /**
     * Portable output representation identity.
     */
    readonly pGanttTaskbarDefExportRepresentationId: InputSignal<string | undefined>;
    /**
     * Overrides the root's taskbar shell for this definition. Use the `shell` microsyntax key.
     */
    readonly pGanttTaskbarDefShell: InputSignal<GanttTaskbarShell | undefined>;
    /**
     * Typed template used for the current taskbar.
     */
    readonly template: TemplateRef<GanttTaskbarTemplateContext>;
    /**
     * Narrows implicit, context and named fields for strict Angular templates.
     */
    ngTemplateContextGuard: (_directive: GanttTaskbarDef, _context: unknown) => _context is GanttTaskbarTemplateContext;
}

/**
 * Current taskbar data and an accessible text alternative.
 */
export interface GanttTaskbarPayload {
    accessibleLabel: string;

    actions: GanttActions;
    /**
     * Unrounded, working-duration-weighted descendant completion. Null for non-summaries or no eligible duration.
     */
    readonly rollupProgress: number | null;

    schedule: GanttTaskSchedule | null;

    selected: boolean;
    /**
     * Accepted snapshot for this rendered task and schedule.
     */
    readonly snapshot: GanttReadonly<GanttSnapshot>;

    task: GanttTaskRecord;
}

/**
 * Current readonly taskbar data exposed by pGanttTaskbarDef.
 */
export interface GanttTaskbarTemplateContext {
    $implicit: Pick<GanttReadonly<GanttTaskbarPayload>, 'task' | 'schedule' | 'actions' | 'rollupProgress' | 'selected' | 'accessibleLabel'> &
        Pick<GanttTaskbarPayload, 'snapshot'> & {
            readonly layout: {
                readonly height: number;
                readonly segments: readonly { readonly progress: number; readonly segmentId: string; readonly start: number; readonly width: number }[];
                readonly timeDirection: 'forward' | 'reverse';
                readonly width: number;
            };
            readonly progress: number;
            readonly readOnly: boolean;
        };

    readonly accessibleLabel: string;

    readonly actions: GanttReadonly<GanttActions>;

    context: Pick<GanttReadonly<GanttTaskbarPayload>, 'task' | 'schedule' | 'actions' | 'rollupProgress' | 'selected' | 'accessibleLabel'> &
        Pick<GanttTaskbarPayload, 'snapshot'> & {
            readonly layout: {
                readonly height: number;
                readonly segments: readonly { readonly progress: number; readonly segmentId: string; readonly start: number; readonly width: number }[];
                readonly timeDirection: 'forward' | 'reverse';
                readonly width: number;
            };
            readonly progress: number;
            readonly readOnly: boolean;
        };
    /**
     * Live timed allocation, including active gesture geometry, before viewport clipping.
     */
    readonly layout: {
        readonly height: number;
        readonly segments: readonly { readonly progress: number; readonly segmentId: string; readonly start: number; readonly width: number }[];
        readonly timeDirection: 'forward' | 'reverse';
        readonly width: number;
    };
    /**
     * Progress from 0 to 100, using physical, duration, then work completion. A summary without its own completion uses `rollupProgress`, or 0 when that is null or the project's `physicalRollup` is 'none'.
     */
    readonly progress: number;
    /**
     * Whether the root disables authoring. Task-specific editing rules also apply.
     */
    readonly readOnly: boolean;
    /**
     * Unrounded, working-duration-weighted descendant completion. Null for non-summaries or no eligible duration.
     */
    readonly rollupProgress: number | null;

    readonly schedule: GanttReadonly<GanttTaskSchedule> | null;

    readonly selected: boolean;
    /**
     * Accepted snapshot for this rendered task and schedule.
     */
    readonly snapshot: GanttReadonly<GanttSnapshot>;

    readonly task: GanttReadonly<GanttTaskRecord>;
}

/**
 * Task endpoints with finish on or after start; equal endpoints represent a milestone.
 */
export interface GanttTaskBounds {
    finish: GanttInstant;

    start: GanttInstant;
}

/**
 * Add-task dialog state. Provide it from the dialog component, inside a Gantt root.
 */
export interface GanttTaskCreateModel {
    constructor: () => GanttTaskCreateModel;
    /**
     * Whether the root can add a task to the scheduled project.
     */
    readonly available: Signal<boolean>;
    /**
     * Whether the current fields can be saved.
     */
    readonly canSave: Signal<boolean>;
    /**
     * Field values a new draft starts with.
     */
    readonly defaults: Readonly<TaskFields>;
    /**
     * Current field values, or undefined while closed.
     */
    readonly fields: Signal<Readonly<TaskFields> | undefined>;
    /**
     * Unique id for the dialog form.
     */
    readonly id: string;
    /**
     * Readable messages of the last rejected submission.
     */
    readonly messages: Signal<readonly string[]>;
    /**
     * True while a controlled store holds the submitted task.
     */
    readonly pending: Signal<boolean>;
    /**
     * True while the task is being submitted.
     */
    readonly saving: Signal<boolean>;
    /**
     * Whether the dialog is open.
     */
    readonly visible: Signal<boolean>;
    /**
     * Closes the dialog unless a submission is in flight.
     */
    dismiss: () => void;
    /**
     * Closes the dialog on Escape, outside text composition.
     */
    escape: (event: KeyboardEvent) => void;
    /**
     * Opens the dialog for an invoking button. Returns false when it is already open or unavailable.
     */
    open: (invoker: HTMLButtonElement) => boolean;
    /**
     * Returns focus to the invoking button after the dialog closes.
     */
    restoreFocus: (dialog: HTMLElement) => void;
    /**
     * Adds the task at the end of the project root. A controlled store keeps `pending` true until it settles.
     */
    save: () => Promise<GanttTransactionResult | null>;
    /**
     * Sets one field while editing.
     */
    update: (field: keyof TaskFields, value: string) => void;
}

/**
 * Task editor state and commands. Extend it inside `p-gantt-editor`.
 */
export interface GanttTaskEditorModel {
    constructor: () => GanttTaskEditorModel;
    /**
     * Raw actuals correction fields.
     */
    readonly actual: Signal<GanttActualsFormDraft>;
    /**
     * Whether the task finish is authored. When false the editor offers duration first.
     */
    readonly authoredFinish: Signal<boolean>;
    /**
     * True from a submission until its terminal outcome.
     */
    readonly busy: Signal<boolean>;
    /**
     * Calendars of the plan. Add your own option for the project calendar.
     */
    readonly calendars: Signal<readonly { id: string; name: string }[]>;
    /**
     * Constraint kinds a task can author.
     */
    readonly constraintKinds: readonly GanttConstraintKind[];
    /**
     * Start and finish to show: the entered value, or the task's current dates.
     */
    readonly dates: Signal<{ finish: string; start: string }>;
    /**
     * Duration to show: the entered value, or the calculated duration.
     */
    readonly displayDuration: Signal<GanttQuantityDraft>;
    /**
     * Physical completion to show, as a percentage.
     */
    readonly displayProgress: Signal<string>;
    /**
     * Work to show: the entered value, or the calculated work.
     */
    readonly displayWork: Signal<GanttQuantityDraft>;
    /**
     * Raw task fields as the user entered them.
     */
    readonly draft: Signal<GanttTaskFormDraft>;
    /**
     * True when the form can submit: not busy, and the root allows edits.
     */
    readonly enabled: Signal<boolean>;
    /**
     * Unique id for the element that lists `messages`.
     */
    readonly errorId: string;
    /**
     * Whether the drafted task kind has a duration. Milestones and summaries do not.
     */
    readonly hasDuration: Signal<boolean>;
    /**
     * Diagnostics of the last submission or field check. They reset when the root actions change.
     */
    readonly issues: Signal<ReadonlyArray<GanttDiagnostic>>;
    /**
     * Readable messages for `issues`, built from the root text.
     */
    readonly messages: Signal<ReadonlyArray<string>>;
    /**
     * True while a controlled store holds the submitted transaction.
     */
    readonly pending: Signal<boolean>;
    /**
     * Current editor section.
     */
    readonly section: Signal<GanttTaskEditorSection>;
    /**
     * Resolved root text for field labels and messages.
     */
    readonly text: Signal<Readonly<GanttText>>;
    /**
     * Time units a quantity can use.
     */
    readonly units: readonly GanttTimeUnit[];
    /**
     * Zone of entered dates: the root display zone when the task opened.
     */
    readonly zone: Signal<GanttZone>;
    /**
     * Sets one edge of a protected actual interval.
     */
    actualSegment: (index: number, edge: 'start' | 'end', value: string) => void;
    /**
     * Adds a protected actual interval over the actual dates and returns its id.
     */
    addInterval: () => string | null;
    /**
     * Discards the draft and closes the editor.
     */
    cancel: () => void;
    /**
     * Whether a section has actuals changes that need a correction.
     */
    canCorrect: (section: GanttTaskEditorSection) => boolean;
    /**
     * Chooses which instant the entry at `path` means. Editing that entry clears the choice.
     */
    chooseCivil: (path: string, choice: GanttCivilChoice) => void;
    /**
     * The instants a date entry can mean when its wall time falls in a daylight-saving gap or overlap, earlier first. Empty otherwise. `path` is the draft path, such as `'start'` or `'actual.segments.0.range.end'`.
     */
    civilChoices: (path: string) => readonly { at: GanttInstant; choice: GanttCivilChoice; selected: boolean }[];
    /**
     * Commits the actuals correction. Resolves null when the draft is stale or invalid before any transaction.
     */
    correct: () => Promise<GanttTransactionResult | null>;
    /**
     * The form field a diagnostic points at, or null.
     */
    fieldOf: (diagnostic: GanttDiagnostic) => GanttFormField | null;
    /**
     * Whether a current issue points at `field`.
     */
    invalid: (field: GanttFormField) => boolean;
    /**
     * Merges the drafted task segments.
     */
    merge: () => void;
    /**
     * Validates and commits the draft. Resolves null when the draft is stale or invalid before any transaction.
     */
    save: () => Promise<GanttTransactionResult | null>;
    /**
     * Whether a current issue belongs to a section.
     */
    sectionHasError: (id: GanttTaskEditorSection) => boolean;
    /**
     * Sets one plain task field.
     */
    set: <
        K extends
            | 'calendarId'
            | 'name'
            | 'participation'
            | 'resourceCalendars'
            | 'kind'
            | 'wbs'
            | 'active'
            | 'placement'
            | 'mode'
            | 'effortMode'
            | 'start'
            | 'finish'
            | 'duration'
            | 'work'
            | 'deadline'
            | 'intent'
            | 'splitFirst'
            | 'splitSecond'
            | 'physical'
            | 'constraintKind'
            | 'constraintAt'
    >(
        field: K,
        value: GanttTaskFormDraft[K]
    ) => void;
    /**
     * Sets the actual start, actual finish or correction reason.
     */
    setActual: (field: 'start' | 'finish' | 'reason', value: string) => void;
    /**
     * Sets the value, unit or basis of an actual quantity.
     */
    setActualQuantity: <K extends 'value' | 'unit' | 'basis'>(field: ActualQuantityField, key: K, value: GanttQuantityDraft[K]) => void;
    /**
     * Sets the value, unit or basis of a duration, work or split entry.
     */
    setQuantity: <K extends 'value' | 'unit' | 'basis'>(field: QuantityField, key: K, value: GanttQuantityDraft[K]) => void;
    /**
     * Shows a section.
     */
    showSection: (id: GanttTaskEditorSection) => void;
    /**
     * Splits the drafted task into the two entered segments.
     */
    split: () => void;
    /**
     * Toggles whether the task is active.
     */
    toggleActive: () => void;
}

/**
 * Task editor draft. Dates are civil strings in the form's zone; quantities are raw drafts. A null date is unchanged.
 */
export interface GanttTaskFormDraft {
    active: boolean;

    calendarId: string;

    constraintAt: string;

    constraintKind: GanttConstraintKind;

    deadline: string;

    duration: GanttQuantityDraft;

    effortMode: GanttTaskRecord['effortMode'];

    finish: string | null;

    intent: 'bound' | 'manual';

    kind: GanttTaskRecord['kind'];

    mode: GanttTaskRecord['mode'];

    name: string;

    participation: GanttProjectSettings['participation'];

    physical: string;

    placement: GanttTaskRecord['placement'];

    resourceCalendars: GanttProjectSettings['resourceCalendars'];

    splitFirst: GanttQuantityDraft;

    splitSecond: GanttQuantityDraft;

    start: string | null;

    wbs: string;

    work: GanttQuantityDraft;
}

/**
 * Factory task input. Only name is required; project ownership is inferred only for a sole project.
 */
export type GanttTaskInput = Pick<GanttTaskRecord, 'name'> & Partial<Omit<GanttTaskRecord, 'name'>>;

/**
 * Runtime view notification with current readonly task data; it does not confirm a commit.
 */
export interface GanttTaskInteractionEvent {
    el: HTMLElement | null;

    jsEvent: MouseEvent | PointerEvent | KeyboardEvent;

    ref: GanttTaskRef;

    schedule: GanttReadonly<GanttTaskSchedule> | null;

    task: GanttReadonly<GanttTaskRecord>;

    view: GanttView;
}

/**
 * Completion of the bar that a custom `formatTaskLabel` describes.
 */
export interface GanttTaskLabelContext {
    /**
     * `progress` as a whole percentage in the root locale, as the default summary label prints it.
     */
    readonly formattedProgress: string;
    /**
     * Completion the bar paints, from 0 to 100: physical, then duration, then work completion. A summary without its own completion uses `rollupProgress`, or 0 when that is null or the project's `physicalRollup` is 'none'.
     */
    readonly progress: number;
    /**
     * Unrounded, working-duration-weighted descendant completion. Null for non-summaries or no eligible duration.
     */
    readonly rollupProgress: number | null;
}

/**
 * Authored task facts. Summary values derive from descendants; missing leaf inputs stay absent.
 */
export interface GanttTaskRecord {
    active: boolean;

    actuals?: GanttActuals;

    businessId?: string;

    calendarId?: GanttId;

    completion?: { duration?: GanttDecimal; physical?: GanttDecimal; work?: GanttDecimal };

    constraint: GanttConstraint;

    data?: Readonly<Record<string, GanttJson>>;

    deadline?: GanttInstant;

    duration?: GanttDuration;

    effortMode: 'fixed-duration' | 'fixed-work' | 'fixed-units';

    extension?: GanttExtensionRecord;

    finish?: GanttInstant;

    id: GanttId;

    kind: 'task' | 'summary' | 'milestone' | 'extension';

    mode: 'auto' | 'manual';

    name: string;
    /**
     * Nonnegative authored sibling order, independent of sorting or generated outline text.
     */
    order: number;
    /**
     * Null means a project root; parent references remain within this project.
     */
    parentId: GanttId | null;

    participation?: 'independent' | 'crew';

    placement: 'scheduled' | 'unscheduled';
    /**
     * Integer 0–1000; factory default 500. Higher values are future leveling priority.
     */
    priority: number;

    projectId: GanttId;

    resourceCalendars?: 'intersect' | 'bypass';

    segments: readonly GanttSegment[];

    start?: GanttInstant;

    wbs?: string;

    work?: GanttWork;
}

/**
 * Task identity qualified by its owning project; compare both fields.
 */
export interface GanttTaskRef {
    projectId: GanttId;

    taskId: GanttId;
}

/**
 * Revision-bound task result with separate dependency slack, target slack and analysis availability.
 */
export interface GanttTaskSchedule {
    critical: 'driving' | 'constrained' | 'none' | 'unavailable';

    drivingDependencyIds: readonly GanttId[];

    duration?: GanttDuration;

    early?: GanttTaskBounds;

    finish?: GanttInstant;

    late?: GanttTaskBounds;

    reasons: readonly string[];

    segments: readonly { range: GanttRange; segmentId: GanttId }[];

    slack?: { bound: GanttInstant; calendarId: GanttId; free: GanttDuration; freeSign: 1 | -1; total: GanttDuration; totalSign: 1 | -1 };

    start?: GanttInstant;

    status: 'scheduled' | 'manual' | 'unscheduled' | 'inactive' | 'conflicted' | 'unsupported';

    targetSlack?: { bound: GanttInstant; calendarId: GanttId; duration: GanttSignedDuration; source: 'deadline' | 'project-target' };

    task: GanttTaskRef;

    work?: GanttWork;
}

/**
 * Runtime-only labels and formatting callbacks.
 */
export interface GanttText {
    actionsUnavailable: string;

    actuals: string;

    actualWork: string;

    applyingTaskChange: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    assignment: string;

    assignments: string;

    assignmentUnits: string;

    awaitingHostApproval: string;

    baseline: string;

    calculation: string;

    calculationDiagnostics: string;

    calendar: string;

    cancel: string;

    capacity: string;

    captureBaseline: string;

    checkingDependency: string;

    checkingDependencyCancelable: string;

    checkingTaskChange: string;

    clipboardDenied: string;

    columnsMissingProjectionReferences: string;

    commit: string;

    complete: string;

    conflicted: string;

    constraint: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    continuationPageColumns: string;

    createDependency: string;

    creatingDependency: string;

    dateIntent: string;

    dateIntentConflict: string;

    day: string;

    deleteDependency: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    demand: string;

    dependencies: string;

    dependencyDeclined: string;

    dependencyDropTarget: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    dependencyId: string;

    dependencySelfLink: string;

    dependencySummaryTarget: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    diagnosticPlan: string;

    dismiss: string;

    duration: string;

    editorRequired: string;

    editTask: string;

    error: string;

    exclusiveSource: string;

    expiredSession: string;

    extensionTask: string;

    fatal: string;

    finish: string;

    finishToFinish: string;

    finishToStart: string;

    formatAdditionalDiagnostics: (count: number, formattedCount: string) => string;

    formatAssignmentUnits: (units: string) => string;

    formatCollapseTaskLabel: (task: string) => string;

    formatColumnWidthLabel: (header: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatContinuationInstructions: (none: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatContinuationReference: (source: string, linkedPages: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatContinuationTitle: (page: number) => string;

    formatDeletedTasks: (count: number, formattedCount: string) => string;

    formatDependencyCheckFailed: (detail?: string) => string;

    formatDependencyHandleLabel: (action: string, task: string) => string;

    formatDependencyLabel: (from: string, to: string, relationship: string) => string;

    formatDiagnostic: (diagnostic: GanttDiagnostic) => string;

    formatDiagnosticDetails: (message: string, entities: readonly string[]) => string;

    formatDiagnosticEntity: (kind: string, identity: string, name?: string) => string;

    formatExpandTaskLabel: (task: string) => string;

    formatFieldHint: (label: string, hint: string) => string;

    formatFocusAnnouncement: (task: string, row: string, rows: string, column?: string, columns?: string) => string;

    formatGestureDiagnostic: (scope: string, severity: string, message: string, count: number, formattedCount: string) => string;
    /**
     * Full announcement after a task move commits. Adjustment is empty when none applies.
     */
    formatGestureMoveComplete: (dateRange: string, adjustment: string) => string;
    /**
     * Full announcement when a task move starts. Dates and duration are already formatted.
     */
    formatGestureMoveStart: (name: string, start: string, finish: string, duration: string) => string;

    formatGesturePreview: (dateRange: string, message: string) => string;
    /**
     * Full announcement after a task resize commits. Adjustment is empty when none applies.
     */
    formatGestureResizeComplete: (dateRange: string, adjustment: string) => string;
    /**
     * Full announcement when a task resize starts. The description includes the resized edge's date and the task duration.
     */
    formatGestureResizeStart: (name: string, description: string) => string;

    formatHorizontalScrollLabel: (grid: string) => string;

    formatIndentedTasks: (count: number, formattedCount: string) => string;

    formatInvalidLayout: (detail?: string) => string;

    formatInvalidProjection: (detail?: string) => string;

    formatInvalidTaskRefs: (binding: 'expanded' | 'selection') => string;

    formatInvalidText: (detail?: string) => string;

    formatLinksCreated: (count: number, formattedCount: string) => string;

    formatLinksRemoved: (count: number, formattedCount: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatNextAppendixPage: (page: number) => string;

    formatOutdentedTasks: (count: number, formattedCount: string) => string;

    formatOverload: (overload: string, count: number, formattedCount: string) => string;

    formatOverloadLabel: (overload: string, count: number, formattedCount: string, resource: string) => string;

    formatPlanUpdated: (revision: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatPreviousAppendixPage: (page: number) => string;
    /**
     * Not used for duration or work.
     */
    formatQuantityWithUnit: (value: string, unit: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportAppendixLink: (legend: string, page: number) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportFooter: (page: number, pages: number, documentId: string, revision: number, scope: string, scale: string, zone: string, direction: string, timeDirection: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportLegend: (legend: string, diagnostics: number) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportLinkContinuations: (legend: string, links: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportMetric: (metric: string, value: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportRange: (firstRow: number, lastRow: number, start: string, end: string) => string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportTitle: (project: string, report: string, diagnosticPlan?: string) => string;

    formatResourceTimeline: (resources: string, timeline: string) => string;

    formatSelectedTasks: (count: number, formattedCount: string) => string;

    formatSkippedHiddenTasks: (count: number, formattedCount: string) => string;
    /**
     * Kind part of a Timeline summary bar label. `progress` is the 0 to 100 completion the default summary bar fills, and `formattedProgress` is that value as a percentage in the root locale.
     */
    formatSummaryProgress: (kind: string, progress: number, formattedProgress: string) => string;

    formatTaskChangeFailed: (detail?: string) => string;

    formatTaskChangeFailure: (message: string) => string;

    formatTaskDateRange: (start: string, finish: string) => string;

    formatTaskDescription: (name: string, start: string, finish: string, duration: string, status: string) => string;

    formatTaskDuration: (value: string, unit: GanttTimeUnit) => string;
    /**
     * Replaces the full accessible name and tooltip of a Timeline bar. `label` carries the completion the bar paints.
     */
    formatTaskLabel: (task: GanttReadonly<GanttTaskRecord>, schedule: GanttReadonly<GanttTaskSchedule> | null, label: GanttTaskLabelContext) => string;

    formatTaskStatus: (status: GanttTaskSchedule['status'] | 'pending') => string;

    formatTimelineTaskLabel: (name: string, kind: string, dateRange: string, duration: string, status: string) => string;

    formatUnscheduledTask: (name: string, status: string) => string;

    formatWorkCapacity: (work: string, capacity: string) => string;

    gestureAdjusted: string;

    gestureManualStart: string;
    /**
     * Live announcement when a task move is cancelled.
     */
    gestureMoveCancelled: string;
    /**
     * Live announcement when a task resize is cancelled.
     */
    gestureResizeCancelled: string;

    gridWidth: string;

    hostApprovalHandoff: string;

    hours: string;

    inactive: string;

    info: string;

    invalidBaselineIds: string;

    invalidCellWidth: string;

    invalidColumns: string;

    invalidDecimal: string;

    invalidDirection: string;

    invalidDisplayFormat: string;

    invalidDraftIdentity: string;

    invalidDuration: string;

    invalidGridWidth: string;

    invalidOutlineDestination: string;

    invalidOverscan: string;

    invalidPercent: string;

    invalidProject: string;

    invalidRowHeight: string;

    invalidScale: string;

    invalidShift: string;

    invalidStore: string;

    invalidTaskSelection: string;

    invalidView: string;

    invalidVirtualization: string;

    invalidWholeNumber: string;

    licenseVerificationFailed: string;

    linkNeedsTwoTasks: string;

    loadInterval: string;

    manual: string;

    manualDate: string;

    mergeSplitsBeforeMilestone: string;

    milestone: string;

    month: string;

    name: string;

    newTask: string;

    noAssignments: string;

    noCapacity: string;

    noDuration: string;

    noFinish: string;

    noLinksToRemove: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    none: string;

    noResources: string;

    noStart: string;

    noWorkResources: string;

    overload: string;

    partial: string;

    partialData: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    peak: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    peakUnits: string;

    pending: string;

    physicalCompletion: string;

    plan: string;

    planDiagnostics: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    preparedPrint: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    printTitle: string;

    projectionSourceRequired: string;

    readOnlyPlan: string;

    redo: string;

    releaseToCreateDependency: string;

    remainingDuration: string;

    remainingWork: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportAssignments: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportFilteredScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportForward: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportLtr: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportProjectScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportRangeScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportResourceLegend: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportResources: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportReverse: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportRtl: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportSchedule: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportScheduleLegend: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportSelectionScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportViewportScope: string;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    resource: string;

    resourceDiagnostics: string;

    resources: string;

    resourceViewsNotLoaded: string;

    resourceWorkload: string;

    reversedTaskDates: string;

    save: string;

    saved: string;

    scheduled: string;

    schedulingBound: string;

    seconds: string;

    selectionCleared: string;

    splitFirst: string;

    splitSecond: string;

    staleDependency: string;

    staleDraft: string;

    staleGesture: string;

    staleRecord: string;

    start: string;

    startToFinish: string;

    startToStart: string;

    status: string;

    summary: string;

    task: string;

    taskChangeConflict: string;

    taskChangeRejected: string;

    taskNotAdded: string;

    taskNotVisible: string;

    taskOutsideProject: string;

    tasks: string;

    tasksAlreadyLinked: string;

    timeline: string;

    timelineRequired: string;

    timeZone: string;

    unchangedTaskDates: string;

    undo: string;

    unscheduled: string;

    unsupported: string;

    warning: string;

    week: string;

    withinCapacity: string;

    work: string;

    workloadDiagnostics: string;
}

/**
 * Optional runtime-only overrides; saved quantities retain their meaning.
 */
export interface GanttTextOverrides {
    actionsUnavailable?: string | undefined;

    actuals?: string | undefined;

    actualWork?: string | undefined;

    applyingTaskChange?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    assignment?: string | undefined;

    assignments?: string | undefined;

    assignmentUnits?: string | undefined;

    awaitingHostApproval?: string | undefined;

    baseline?: string | undefined;

    calculation?: string | undefined;

    calculationDiagnostics?: string | undefined;

    calendar?: string | undefined;

    cancel?: string | undefined;

    capacity?: string | undefined;

    captureBaseline?: string | undefined;

    checkingDependency?: string | undefined;

    checkingDependencyCancelable?: string | undefined;

    checkingTaskChange?: string | undefined;

    clipboardDenied?: string | undefined;

    columnsMissingProjectionReferences?: string | undefined;

    commit?: string | undefined;

    complete?: string | undefined;

    conflicted?: string | undefined;

    constraint?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    continuationPageColumns?: string | undefined;

    createDependency?: string | undefined;

    creatingDependency?: string | undefined;

    dateIntent?: string | undefined;

    dateIntentConflict?: string | undefined;

    day?: string | undefined;

    deleteDependency?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    demand?: string | undefined;

    dependencies?: string | undefined;

    dependencyDeclined?: string | undefined;

    dependencyDropTarget?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    dependencyId?: string | undefined;

    dependencySelfLink?: string | undefined;

    dependencySummaryTarget?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    diagnosticPlan?: string | undefined;

    dismiss?: string | undefined;

    duration?: string | undefined;

    editorRequired?: string | undefined;

    editTask?: string | undefined;

    error?: string | undefined;

    exclusiveSource?: string | undefined;

    expiredSession?: string | undefined;

    extensionTask?: string | undefined;

    fatal?: string | undefined;

    finish?: string | undefined;

    finishToFinish?: string | undefined;

    finishToStart?: string | undefined;

    formatAdditionalDiagnostics?: ((count: number, formattedCount: string) => string) | undefined;

    formatAssignmentUnits?: ((units: string) => string) | undefined;

    formatCollapseTaskLabel?: ((task: string) => string) | undefined;

    formatColumnWidthLabel?: ((header: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatContinuationInstructions?: ((none: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatContinuationReference?: ((source: string, linkedPages: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatContinuationTitle?: ((page: number) => string) | undefined;

    formatDeletedTasks?: ((count: number, formattedCount: string) => string) | undefined;

    formatDependencyCheckFailed?: ((detail?: string) => string) | undefined;

    formatDependencyHandleLabel?: ((action: string, task: string) => string) | undefined;

    formatDependencyLabel?: ((from: string, to: string, relationship: string) => string) | undefined;

    formatDiagnostic?: ((diagnostic: GanttDiagnostic) => string) | undefined;

    formatDiagnosticDetails?: ((message: string, entities: readonly string[]) => string) | undefined;

    formatDiagnosticEntity?: ((kind: string, identity: string, name?: string) => string) | undefined;

    formatExpandTaskLabel?: ((task: string) => string) | undefined;

    formatFieldHint?: ((label: string, hint: string) => string) | undefined;

    formatFocusAnnouncement?: ((task: string, row: string, rows: string, column?: string, columns?: string) => string) | undefined;

    formatGestureDiagnostic?: ((scope: string, severity: string, message: string, count: number, formattedCount: string) => string) | undefined;
    /**
     * Full announcement after a task move commits. Adjustment is empty when none applies.
     */
    formatGestureMoveComplete?: ((dateRange: string, adjustment: string) => string) | undefined;
    /**
     * Full announcement when a task move starts. Dates and duration are already formatted.
     */
    formatGestureMoveStart?: ((name: string, start: string, finish: string, duration: string) => string) | undefined;

    formatGesturePreview?: ((dateRange: string, message: string) => string) | undefined;
    /**
     * Full announcement after a task resize commits. Adjustment is empty when none applies.
     */
    formatGestureResizeComplete?: ((dateRange: string, adjustment: string) => string) | undefined;
    /**
     * Full announcement when a task resize starts. The description includes the resized edge's date and the task duration.
     */
    formatGestureResizeStart?: ((name: string, description: string) => string) | undefined;

    formatHorizontalScrollLabel?: ((grid: string) => string) | undefined;

    formatIndentedTasks?: ((count: number, formattedCount: string) => string) | undefined;

    formatInvalidLayout?: ((detail?: string) => string) | undefined;

    formatInvalidProjection?: ((detail?: string) => string) | undefined;

    formatInvalidTaskRefs?: ((binding: 'expanded' | 'selection') => string) | undefined;

    formatInvalidText?: ((detail?: string) => string) | undefined;

    formatLinksCreated?: ((count: number, formattedCount: string) => string) | undefined;

    formatLinksRemoved?: ((count: number, formattedCount: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatNextAppendixPage?: ((page: number) => string) | undefined;

    formatOutdentedTasks?: ((count: number, formattedCount: string) => string) | undefined;

    formatOverload?: ((overload: string, count: number, formattedCount: string) => string) | undefined;

    formatOverloadLabel?: ((overload: string, count: number, formattedCount: string, resource: string) => string) | undefined;

    formatPlanUpdated?: ((revision: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatPreviousAppendixPage?: ((page: number) => string) | undefined;
    /**
     * Not used for duration or work.
     */
    formatQuantityWithUnit?: ((value: string, unit: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportAppendixLink?: ((legend: string, page: number) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportFooter?: ((page: number, pages: number, documentId: string, revision: number, scope: string, scale: string, zone: string, direction: string, timeDirection: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportLegend?: ((legend: string, diagnostics: number) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportLinkContinuations?: ((legend: string, links: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportMetric?: ((metric: string, value: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportRange?: ((firstRow: number, lastRow: number, start: string, end: string) => string) | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    formatReportTitle?: ((project: string, report: string, diagnosticPlan?: string) => string) | undefined;

    formatResourceTimeline?: ((resources: string, timeline: string) => string) | undefined;

    formatSelectedTasks?: ((count: number, formattedCount: string) => string) | undefined;

    formatSkippedHiddenTasks?: ((count: number, formattedCount: string) => string) | undefined;
    /**
     * Kind part of a Timeline summary bar label. `progress` is the 0 to 100 completion the default summary bar fills, and `formattedProgress` is that value as a percentage in the root locale.
     */
    formatSummaryProgress?: ((kind: string, progress: number, formattedProgress: string) => string) | undefined;

    formatTaskChangeFailed?: ((detail?: string) => string) | undefined;

    formatTaskChangeFailure?: ((message: string) => string) | undefined;

    formatTaskDateRange?: ((start: string, finish: string) => string) | undefined;

    formatTaskDescription?: ((name: string, start: string, finish: string, duration: string, status: string) => string) | undefined;

    formatTaskDuration?: ((value: string, unit: GanttTimeUnit) => string) | undefined;
    /**
     * Replaces the full accessible name and tooltip of a Timeline bar. `label` carries the completion the bar paints.
     */
    formatTaskLabel?: ((task: GanttReadonly<GanttTaskRecord>, schedule: GanttReadonly<GanttTaskSchedule> | null, label: GanttTaskLabelContext) => string) | undefined;

    formatTaskStatus?: ((status: GanttTaskSchedule['status'] | 'pending') => string) | undefined;

    formatTimelineTaskLabel?: ((name: string, kind: string, dateRange: string, duration: string, status: string) => string) | undefined;

    formatUnscheduledTask?: ((name: string, status: string) => string) | undefined;

    formatWorkCapacity?: ((work: string, capacity: string) => string) | undefined;

    gestureAdjusted?: string | undefined;

    gestureManualStart?: string | undefined;
    /**
     * Live announcement when a task move is cancelled.
     */
    gestureMoveCancelled?: string | undefined;
    /**
     * Live announcement when a task resize is cancelled.
     */
    gestureResizeCancelled?: string | undefined;

    gridWidth?: string | undefined;

    hostApprovalHandoff?: string | undefined;

    hours?: string | undefined;

    inactive?: string | undefined;

    info?: string | undefined;

    invalidBaselineIds?: string | undefined;

    invalidCellWidth?: string | undefined;

    invalidColumns?: string | undefined;

    invalidDecimal?: string | undefined;

    invalidDirection?: string | undefined;

    invalidDisplayFormat?: string | undefined;

    invalidDraftIdentity?: string | undefined;

    invalidDuration?: string | undefined;

    invalidGridWidth?: string | undefined;

    invalidOutlineDestination?: string | undefined;

    invalidOverscan?: string | undefined;

    invalidPercent?: string | undefined;

    invalidProject?: string | undefined;

    invalidRowHeight?: string | undefined;

    invalidScale?: string | undefined;

    invalidShift?: string | undefined;

    invalidStore?: string | undefined;

    invalidTaskSelection?: string | undefined;

    invalidView?: string | undefined;

    invalidVirtualization?: string | undefined;

    invalidWholeNumber?: string | undefined;

    licenseVerificationFailed?: string | undefined;

    linkNeedsTwoTasks?: string | undefined;

    loadInterval?: string | undefined;

    manual?: string | undefined;

    manualDate?: string | undefined;

    mergeSplitsBeforeMilestone?: string | undefined;

    milestone?: string | undefined;

    month?: string | undefined;

    name?: string | undefined;

    newTask?: string | undefined;

    noAssignments?: string | undefined;

    noCapacity?: string | undefined;

    noDuration?: string | undefined;

    noFinish?: string | undefined;

    noLinksToRemove?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    none?: string | undefined;

    noResources?: string | undefined;

    noStart?: string | undefined;

    noWorkResources?: string | undefined;

    overload?: string | undefined;

    partial?: string | undefined;

    partialData?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    peak?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    peakUnits?: string | undefined;

    pending?: string | undefined;

    physicalCompletion?: string | undefined;

    plan?: string | undefined;

    planDiagnostics?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    preparedPrint?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    printTitle?: string | undefined;

    projectionSourceRequired?: string | undefined;

    readOnlyPlan?: string | undefined;

    redo?: string | undefined;

    releaseToCreateDependency?: string | undefined;

    remainingDuration?: string | undefined;

    remainingWork?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportAssignments?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportFilteredScope?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportForward?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportLtr?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportProjectScope?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportRangeScope?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportResourceLegend?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportResources?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportReverse?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportRtl?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportSchedule?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportScheduleLegend?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportSelectionScope?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    reportViewportScope?: string | undefined;
    /**
     * Used by detached export and print output, which always uses the English default. An override has no effect there.
     */
    resource?: string | undefined;

    resourceDiagnostics?: string | undefined;

    resources?: string | undefined;

    resourceViewsNotLoaded?: string | undefined;

    resourceWorkload?: string | undefined;

    reversedTaskDates?: string | undefined;

    save?: string | undefined;

    saved?: string | undefined;

    scheduled?: string | undefined;

    schedulingBound?: string | undefined;

    seconds?: string | undefined;

    selectionCleared?: string | undefined;

    splitFirst?: string | undefined;

    splitSecond?: string | undefined;

    staleDependency?: string | undefined;

    staleDraft?: string | undefined;

    staleGesture?: string | undefined;

    staleRecord?: string | undefined;

    start?: string | undefined;

    startToFinish?: string | undefined;

    startToStart?: string | undefined;

    status?: string | undefined;

    summary?: string | undefined;

    task?: string | undefined;

    taskChangeConflict?: string | undefined;

    taskChangeRejected?: string | undefined;

    taskNotAdded?: string | undefined;

    taskNotVisible?: string | undefined;

    taskOutsideProject?: string | undefined;

    tasks?: string | undefined;

    tasksAlreadyLinked?: string | undefined;

    timeline?: string | undefined;

    timelineRequired?: string | undefined;

    timeZone?: string | undefined;

    unchangedTaskDates?: string | undefined;

    undo?: string | undefined;

    unscheduled?: string | undefined;

    unsupported?: string | undefined;

    warning?: string | undefined;

    week?: string | undefined;

    withinCapacity?: string | undefined;

    work?: string | undefined;

    workloadDiagnostics?: string | undefined;
}

/**
 * Native bars, summaries and milestones from accepted calculated dates.
 */
export interface GanttTimeline {
    constructor: () => GanttTimeline;
    /**
     * Positive finite width of each day, week or month interval in pixels.
     */
    readonly cellWidth: InputSignal<number>;
    /**
     * Accessible timeline name.
     */
    readonly label: InputSignal<string | undefined>;
    /**
     * Time header interval.
     */
    readonly scale: InputSignal<'day' | 'week' | 'month'>;
    /**
     * Focus the mounted timeline region.
     */
    focus: () => GanttResult<void>;
    /**
     * Scroll a visible project task into view without changing the model.
     */
    reveal: (task: GanttTaskRef) => GanttResult<void>;
}

/**
 * Logical focus and task navigation for the mounted timeline.
 */
export interface GanttTimelineHandle {
    focus: () => GanttResult<void>;

    reveal: (task: GanttTaskRef) => GanttResult<void>;
}

/**
 * Keyboard toolbar for projected controls or a typed toolbar definition.
 */
export interface GanttToolbar {
    constructor: () => GanttToolbar;
    /**
     * Accessible toolbar name, defaulting to the tasks label.
     */
    readonly label: InputSignal<string | undefined>;
    /**
     * Mounted toolbar element.
     */
    readonly root: HTMLElement | null;
}

/**
 * Current availability of one toolbar command.
 */
export interface GanttToolbarCommandState {
    disabled: boolean;

    group: 'outline' | 'clipboard' | 'links';

    id: GanttToolbarCommand;
}

/**
 * Native toolbar content definition.
 */
export interface GanttToolbarDef {
    constructor: () => GanttToolbarDef;
    /**
     * Current typed structural template.
     */
    readonly template: TemplateRef<GanttRootTemplateContext>;
    /**
     * Narrows implicit, context and named template fields.
     */
    ngTemplateContextGuard: (_directive: GanttToolbarDef, _context: unknown) => _context is GanttRootTemplateContext;
}

/**
 * Mounted toolbar host.
 */
export interface GanttToolbarHandle {
    readonly root: HTMLElement | null;
}

/**
 * Toolbar state and plan commands for the current selection. Extend it inside a Gantt root.
 */
export interface GanttToolbarModel {
    constructor: () => GanttToolbarModel;
    /**
     * Baseline chosen for replacement.
     */
    readonly baselineId: Signal<string | null>;
    /**
     * Baselines of the plan.
     */
    readonly baselineOptions: Signal<readonly { id: string; name: string }[]>;
    /**
     * True from a submission until its terminal outcome.
     */
    readonly busy: Signal<boolean>;
    /**
     * Outline, clipboard and link commands with their availability. While the root is read-only, only `'copy-cells'` remains, because the others change the plan.
     */
    readonly commands: Signal<readonly GanttToolbarCommandState[]>;
    /**
     * `'copied'` after task cells reach the clipboard, otherwise empty.
     */
    readonly copyStatus: Signal<'copied' | ''>;
    /**
     * True when the form can submit: not busy, and the root allows edits.
     */
    readonly enabled: Signal<boolean>;
    /**
     * Unique id for the element that lists `messages`.
     */
    readonly errorId: string;
    /**
     * How duplication handles links to tasks outside the selection.
     */
    readonly externalLinks: Signal<ExternalLinks>;
    /**
     * Replacement targets for external links when `externalLinks` is `'map'`.
     */
    readonly externalMap: Signal<readonly { from: GanttTaskRef; to: GanttTaskRef }[]>;
    /**
     * Tasks outside the selected subtrees that share a link with them.
     */
    readonly externalTasks: Signal<readonly GanttReadonly<GanttTaskRecord>[]>;
    /**
     * Diagnostics of the last submission or field check. They reset when the root actions change.
     */
    readonly issues: Signal<ReadonlyArray<GanttDiagnostic>>;
    /**
     * Readable messages for `issues`, built from the root text.
     */
    readonly messages: Signal<ReadonlyArray<string>>;
    /**
     * Parent chosen for moving the selected task. Null is the project root.
     */
    readonly parentId: Signal<string | null>;
    /**
     * Tasks that can become the parent of the selected task. Add your own option for the project root.
     */
    readonly parentOptions: Signal<readonly { id: string; name: string }[]>;
    /**
     * True while a controlled store holds the submitted transaction.
     */
    readonly pending: Signal<boolean>;
    /**
     * Physical completion percentage for the selection.
     */
    readonly progress: Signal<string>;
    /**
     * Project of the current single-project schedule, or undefined.
     */
    readonly project: Signal<GanttReadonly<GanttProjectRecord> | undefined>;
    /**
     * True while the root is read-only. The copied toolbars render no authoring control then.
     */
    readonly readOnly: Signal<boolean>;
    /**
     * Civil date-time after which remaining work is rescheduled. Defaults to the status date or anchor.
     */
    readonly rescheduleAfter: Signal<string>;
    /**
     * Selected task records.
     */
    readonly selected: Signal<readonly GanttReadonly<GanttTaskRecord>[]>;
    /**
     * Tasks of the scheduled project, for relinking.
     */
    readonly taskOptions: Signal<readonly { id: string; name: string }[]>;
    /**
     * Resolved root text for field labels and messages.
     */
    readonly text: Signal<Readonly<GanttText>>;
    /**
     * Views the root can show.
     */
    readonly views: readonly GanttView[];
    /**
     * Zone of entered dates: the root display zone when the draft opened.
     */
    readonly zone: Signal<string>;
    /**
     * Sets the physical completion of every selected task, skipping collapsed or filtered ones. Resolves null when the entry is invalid.
     */
    bulkProgress: () => Promise<GanttTransactionResult | null>;
    /**
     * Captures a baseline of the scheduled project.
     */
    captureBaseline: (name: string) => Promise<GanttTransactionResult | null>;
    /**
     * Chooses which instant the entry at `path` means. Editing that entry clears the choice.
     */
    chooseCivil: (path: string, choice: GanttCivilChoice) => void;
    /**
     * The instants a date entry can mean when its wall time falls in a daylight-saving gap or overlap, earlier first. Empty otherwise. `path` is the draft path, such as `'start'` or `'actual.segments.0.range.end'`.
     */
    civilChoices: (path: string) => readonly { at: GanttInstant; choice: GanttCivilChoice; selected: boolean }[];
    /**
     * Duplicates the selected subtrees into the scheduled project. Collapsed or filtered tasks are skipped.
     */
    duplicate: () => Promise<GanttTransactionResult | null>;
    /**
     * Opens the editor for the first selected task.
     */
    edit: () => void;
    /**
     * The form field a diagnostic points at, or null.
     */
    fieldOf: (diagnostic: GanttDiagnostic) => GanttFormField | null;
    /**
     * Whether a current issue points at `field`.
     */
    invalid: (field: GanttFormField) => boolean;
    /**
     * Sets the replacement target of an external link.
     */
    mapExternal: (from: GanttTaskRef, to: GanttTaskRef) => void;
    /**
     * Moves the first selected task that is not collapsed or filtered under a parent, last among its children.
     */
    moveTo: (parentId: string | null) => Promise<GanttTransactionResult | null>;
    /**
     * Replaces a baseline with the current schedule. It keeps its name unless you pass one.
     */
    replaceBaseline: (record: GanttReadonly<GanttBaselineRecord>, name?: string) => Promise<GanttTransactionResult | null>;
    /**
     * Reschedules the remaining work of the selection after `rescheduleAfter`, skipping collapsed or filtered tasks.
     */
    reschedule: () => Promise<GanttTransactionResult | null>;
    /**
     * Runs an outline, clipboard or link command on the selected tasks, skipping collapsed or filtered ones. `'add-summary'` needs `summaryName`.
     * `'insert-task'` adds a task above the first selected row, selects it and opens the editor.
     * `'link-tasks'` needs the `jsEvent` of the click or key that ran it, which `linkCreate` receives.
     */
    run: (id: GanttToolbarCommand, options?: ToolbarRunOptions) => Promise<GanttTransactionResult | null>;
    /**
     * Sets one toolbar entry.
     */
    set: <K extends ToolbarField>(field: K, value: ToolbarValues[K]) => void;
}

/**
 * Current tooltip content.
 */
export interface GanttTooltipContext {
    readonly actions: GanttActions;

    readonly schedule: Signal<GanttReadonly<GanttTaskSchedule> | null>;

    readonly task: Signal<GanttReadonly<GanttTaskRecord>>;

    readonly text: Signal<string>;
}

/**
 * Native tooltip content definition.
 */
export interface GanttTooltipDef {
    constructor: () => GanttTooltipDef;
    /**
     * Primary structural selector.
     */
    readonly pGanttTooltipDef: InputSignal<GanttTaskRecord['kind'] | '' | null>;
    /**
     * Current typed structural template.
     */
    readonly template: TemplateRef<GanttTooltipTemplateContext>;
    /**
     * Narrows implicit, context and named template fields.
     */
    ngTemplateContextGuard: (_directive: GanttTooltipDef, _context: unknown) => _context is GanttTooltipTemplateContext;
}

/**
 * Readable task tooltip; native interactions and providers are runtime-only.
 */
export interface GanttTooltipPayload {
    actions: GanttActions;

    schedule: GanttTaskSchedule | null;

    task: GanttTaskRecord;

    text: string;
}

/**
 * Current readonly tooltip structural content.
 */
export interface GanttTooltipTemplateContext {
    $implicit: GanttReadonly<GanttTooltipPayload>;

    readonly actions: GanttReadonly<GanttActions>;

    context: GanttReadonly<GanttTooltipPayload>;

    readonly schedule: GanttReadonly<GanttTaskSchedule> | null;

    readonly task: GanttReadonly<GanttTaskRecord>;

    readonly text: string;
}

/**
 * Atomic commands against complete base authority. Feasible calculation is the default commit policy.
 */
export interface GanttTransaction {
    base: GanttVersionContext;

    calculationPolicy?: 'require-feasible' | 'allow-conflicted';

    commands: readonly GanttCommand[];

    id: GanttId;

    origin: GanttOrigin;
}

/**
 * Transaction outcome, distinct from calculation success and controlled host acceptance.
 */
export interface GanttTransactionResult {
    context: GanttVersionContext;

    diagnostics: readonly GanttDiagnostic[];

    status: 'committed' | 'pending' | 'rejected' | 'cancelled' | 'stale' | 'duplicate' | 'noop';

    transactionId: GanttId;
}

/**
 * Signed current-minus-baseline differences; absent or incompatible values remain unresolved.
 */
export interface GanttVarianceResult {
    baselineId: GanttId;

    context: GanttVersionContext;

    tasks: readonly { duration?: GanttSignedDuration; finish?: GanttSignedDuration; start?: GanttSignedDuration; status: 'comparable' | 'missing-current' | 'missing-baseline' | 'unresolved'; task: GanttTaskRef; work?: GanttSignedWork }[];
}

/**
 * Authored revision authority, independent of schema version, store lifetime and host persistence tokens.
 */
export interface GanttVersionContext {
    documentId: GanttId;

    editRevision: number;

    editVersion: 1;

    hostVersion?: { authority: string; token: string };

    scenarioId?: GanttId;

    settingsRevision: number;

    versionId?: GanttId;
}

/**
 * Captured authored state with local reference resolution and nonrecursive version lineage.
 */
export interface GanttVersionRecord {
    authorId?: string;

    base: GanttVersionContext;

    capturedAt: GanttInstant;

    id: GanttId;

    name: string;

    parentVersionId?: GanttId;

    provenanceIds: readonly GanttId[];
    /**
     * Complete captured authored state; references resolve here rather than in live collections.
     */
    state: GanttAuthoredState;
}

/**
 * ISO weekday replacement rule. An empty shifts list explicitly closes that weekday.
 */
export interface GanttWeekday {
    day: 1 | 2 | 3 | 4 | 5 | 6 | 7;

    shifts: readonly GanttLocalShift[];
}

/**
 * Resource effort independent of units. Day/week input uses the owning project conversions.
 */
export interface GanttWork {
    unit: GanttTimeUnit;

    value: GanttQuantityValue;
}

/**
 * Grid and timeline share vertical scroll while retaining independent horizontal ranges.
 */
export interface GanttWorkspace {
    constructor: () => GanttWorkspace;
    /**
     * Grid pane width in pixels. A positive finite width is used exactly. Omit it or pass `undefined` to fit complete columns after layout.
     */
    readonly gridWidth: InputSignal<number | undefined | undefined>;
    /**
     * Focus the mounted workspace.
     */
    focus: () => GanttResult<void>;
}

/**
 * Logical focus entry for a synchronized workspace.
 */
export interface GanttWorkspaceHandle {
    focus: () => GanttResult<void>;
}

/**
 * Bounded data-workbook import. No formulas, macros, external relationships or implicit URL access.
 */
export interface GanttXlsxImportOptions {
    /**
     * Positive finite parse/mapping deadline; defaults to 60,000 milliseconds.
     */
    deadlineMs?: number;
    /**
     * Compressed ZIP bytes; default 64 MiB.
     */
    maxCompressedBytes?: number;
    /**
     * Maximum nesting depth; defaults to 64.
     */
    maxDepth?: number;
    /**
     * Combined expanded ZIP bytes; default 256 MiB.
     */
    maxExpandedBytes?: number;
    /**
     * Maximum combined extension JSON bytes; defaults to 8 MiB.
     */
    maxExtensionBytes?: number;
    /**
     * Maximum total records; defaults to 1,000,000.
     */
    maxRecords?: number;
    /**
     * Maximum physical rows per sheet, including the two profile header rows; default 1,000,000.
     */
    maxRowsPerSheet?: number;
    /**
     * Maximum workbook sheets; default 100.
     */
    maxSheets?: number;
    /**
     * Maximum UTF-8 source bytes; defaults to 64 MiB.
     */
    maxSourceBytes?: number;
    /**
     * Receives bounded parsing/mapping progress without changing a live store.
     */
    onProgress?: (progress: { completed: number; stage: string; total?: number }) => void;

    profile: typeof GANTT_XLSX_PROFILE;
    /**
     * Caller-owned cancellation signal, used only while this operation runs.
     */
    signal?: AbortSignal;
}

/* ---- Supplemental declarations: identifiers the contract JSON leaks without defining them. ---- */

/** Resource limits applied by `deserializeGanttModel` and `inspectGanttDocument`. */
export interface Limits {
    maxBytes: number;
    maxDepth: number;
    maxRecords: number;
    maxStringLength: number;
}

/** Document-level metadata that a commit reports before and after an edit. */
export interface GanttDocumentMetadata {
    readonly currency?: GanttCurrencyPolicy;
    readonly editRevision: number;
    readonly id: GanttId;
    readonly name: string;
    readonly schemaVersion: { readonly major: 1; readonly minor: number };
    readonly settingsRevision: number;
}

/** Authored order change: the zero-based position of a record before and after an edit (null marks insertion or removal). */
export interface GanttAuthoredOrderDelta {
    readonly after: number | null;
    readonly before: number | null;
    readonly collection: GanttCollection;
    readonly key: GanttRecordKey;
}

/** Authored record change with exact before and after values and a scoped key. */
export type GanttAuthoredRecordDelta = {
    [K in GanttCollection]: { readonly after: GanttReadonly<GanttCollections[K]> | null; readonly before: GanttReadonly<GanttCollections[K]> | null; readonly collection: K; readonly key: GanttRecordKey };
}[GanttCollection];

/** Scheduled dependency identity: the successor project and the dependency ID. */
export interface GanttScheduledDependencyRef {
    readonly dependencyId: GanttId;
    readonly projectId: GanttId;
}

/** Scheduled order change: the zero-based position of a key before and after an edit (null marks insertion or removal). */
export interface GanttOrderDelta<K> {
    readonly after: number | null;
    readonly before: number | null;
    readonly key: K;
}

/** Scheduled record change with exact before and after values. */
export interface GanttRecordDelta<K, V> {
    readonly after: GanttReadonly<V> | null;
    readonly before: GanttReadonly<V> | null;
    readonly key: K;
}

/** Calculation metadata that a scheduled delta reports before and after an edit. */
export interface GanttScheduleMetadata {
    readonly context: GanttReadonly<GanttCalculationContext>;
    readonly status: GanttSchedule['status'];
    readonly diagnostics: GanttReadonly<GanttSchedule['diagnostics']>;
}

export type Day = GanttWeekday['day'];
export type WeekSection = 'week' | 'workweek' | 'override';
export type NumberSection = 'workweek' | 'override' | 'rule';
export type CalendarRecord = GanttCalendarRecord;
export type DependencyLink = { readonly dependency: GanttReadonly<GanttDependencyRecord>; readonly direction: 'predecessor' | 'successor'; readonly other: GanttTaskRef };
export type ReadonlySnapshotPayload<T> = { readonly [K in keyof T]: T[K] extends (...args: never[]) => unknown ? T[K] : GanttReadonly<T[K]> };
export type PeriodKind = 'units' | 'work' | 'material' | 'capacity' | 'actual';
export type AssignmentQuantity = 'work' | 'actualWork' | 'remainingWork';
export type TaskFields = { readonly [K in keyof GanttTaskFormDraft]?: GanttTaskFormDraft[K] };
export type QuantityField = 'duration' | 'work' | 'remainingDuration' | 'remainingWork';
export type ActualQuantityField = 'duration' | 'work' | 'remainingDuration' | 'remainingWork';
export type ExternalLinks = readonly { readonly entity: GanttExternalId['entity']; readonly externalId: GanttExternalId['externalId']; readonly localId: GanttId; readonly system: string }[];
export type ToolbarRunOptions = { readonly jsEvent?: MouseEvent | PointerEvent | KeyboardEvent; readonly [key: string]: unknown };
export type ToolbarField = 'progress' | 'parent' | 'order' | 'rescheduleAfter' | 'baselineId' | 'baselineName';
export type ToolbarValues = { readonly [K in ToolbarField]: string };

/** Profile identifier of the optional MSPDI interchange. */
export declare const GANTT_MSPDI_PROFILE: 'mspdi-project-2007-plus-1';
/** Profile identifier of the optional XLSX interchange. */
export declare const GANTT_XLSX_PROFILE: 'primeui-gantt-data-1';
