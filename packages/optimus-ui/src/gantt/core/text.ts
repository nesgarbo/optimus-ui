/**
 * Runtime text of the Gantt: the complete English labels and readable formatters (`ENGLISH_GANTT_TEXT`) and the resolver that fills the
 * keys an application leaves out (`resolveGanttText`). Pure TypeScript: no Angular, no DOM, safe in a Worker.
 */
import type { GanttReadonly, GanttTaskRecord, GanttTaskSchedule, GanttText, GanttTextOverrides } from '@openng/optimus-ui/types/gantt';
import { formatGanttQuantity } from './quantity';

const statusWord = (status: GanttTaskSchedule['status'] | 'pending'): string => (ENGLISH_GANTT_TEXT[status] as string).toLowerCase();

/** The default accessible description of a task: `formatTaskDescription` over the schedule's raw start, finish and duration (in hours). */
function describeTask(text: Readonly<GanttText>, task: GanttReadonly<GanttTaskRecord>, schedule: GanttReadonly<GanttTaskSchedule> | null | undefined): string {
    const duration = schedule?.duration ? formatGanttQuantity(schedule.duration, { locale: 'en-US', maximumFractionDigits: 3, text, unit: 'hour' }) : text.noDuration;
    return text.formatTaskDescription(task.name, String(schedule?.start ?? text.noStart), String(schedule?.finish ?? text.noFinish), duration, text.formatTaskStatus(schedule?.status ?? 'pending'));
}

const noun = (count: number, one: string, many: string): string => (count === 1 ? one : many);
const moveStart =
    (start = 'Start', finish = 'finish') =>
    (name: string, startDate: string, finishDate: string, duration: string): string =>
        `Moving ${name}. ${start} ${startDate}, ${finish} ${finishDate}, ${duration}.`;

/** The English labels and formatters. Callbacks never throw; labels are plain strings. */
export const ENGLISH_GANTT_TEXT: Readonly<GanttText> = Object.freeze({
    actionsUnavailable: 'This action is not available.',
    actuals: 'Actuals',
    actualWork: 'Actual work',
    applyingTaskChange: 'Applying task change.',
    assignment: 'Assignment',
    assignments: 'Assignments',
    assignmentUnits: 'Assignment units',
    awaitingHostApproval: 'Awaiting host approval.',
    baseline: 'Baseline',
    calculation: 'Calculation',
    calculationDiagnostics: 'Calculation diagnostics',
    calendar: 'Calendar',
    cancel: 'Cancel',
    capacity: 'Capacity',
    captureBaseline: 'Capture baseline',
    checkingDependency: 'Checking dependency constraints.',
    checkingDependencyCancelable: 'Checking dependency constraints. Press Escape to cancel.',
    checkingTaskChange: 'Checking working time and constraints. Press Escape to cancel.',
    clipboardDenied: 'Clipboard access was denied. The plan is unchanged.',
    columnsMissingProjectionReferences: 'Columns must retain the active projection references.',
    commit: 'Commit',
    complete: 'Complete',
    conflicted: 'Conflicted',
    constraint: 'Constraint',
    continuationPageColumns: 'Source -> linked chart pages',
    createDependency: 'Create dependency',
    creatingDependency: 'Creating dependency.',
    dateIntent: 'Date intent',
    dateIntentConflict: 'A task has one scheduling bound. Change one bound or choose manual dates.',
    day: 'Day',
    deleteDependency: 'Delete dependency',
    demand: 'Demand',
    dependencies: 'Dependencies',
    dependencyDeclined: 'Dependency creation was declined. Review the plan’s authoring settings and try again.',
    dependencyDropTarget: 'Drop on a task or dependency handle.',
    dependencyId: 'Dependency ID',
    dependencySelfLink: 'A task cannot depend on itself.',
    dependencySummaryTarget: 'Choose a task or milestone instead of a summary.',
    diagnosticPlan: 'DIAGNOSTIC PLAN',
    dismiss: 'Dismiss',
    duration: 'Duration',
    editorRequired: 'Open a task editor before focusing it.',
    editTask: 'Edit task',
    error: 'error',
    exclusiveSource: 'Provide exactly one of value or store.',
    expiredSession: 'This Gantt view session has expired.',
    extensionTask: 'Extension task',
    fatal: 'fatal',
    finish: 'Finish',
    finishToFinish: 'Finish to finish',
    finishToStart: 'Finish to start',
    gestureAdjusted: 'Adjusted to working time and scheduling constraints.',
    gestureManualStart: 'Manual start. Automatic scheduling is disabled for this task.',
    gestureMoveCancelled: 'Move cancelled.',
    gestureResizeCancelled: 'Resize cancelled.',
    gridWidth: 'Grid width',
    hostApprovalHandoff: 'Awaiting host approval. The application owns acceptance or rejection of this change.',
    hours: 'hours',
    inactive: 'inactive',
    info: 'info',
    invalidBaselineIds: 'baselineIds must select existing baselines.',
    invalidCellWidth: 'cellWidth must be positive and finite.',
    invalidColumns: 'Column IDs must be distinct, widths must be positive finite pixels at least minWidth, and custom-field columns must use a declared task field.',
    invalidDecimal: 'Enter an exact decimal with at most 9 decimal places and 30 significant digits.',
    invalidDirection: 'Provide a valid layout and time direction.',
    invalidDisplayFormat: 'Provide a supported locale and displayZone.',
    invalidDraftIdentity: 'An editor draft must retain its task identity.',
    invalidDuration: 'Enter a duration of zero or more.',
    invalidGridWidth: 'gridWidth must be positive and finite.',
    invalidOutlineDestination: 'Choose a task with a valid outline destination.',
    invalidOverscan: 'Overscan counts must be nonnegative safe integers.',
    invalidPercent: 'Enter a percentage with at most 7 decimal places.',
    invalidProject: 'projectId must select an existing project in a live source.',
    invalidRowHeight: 'Every rowHeight must be positive and finite.',
    invalidScale: 'Provide day, week or month scale.',
    invalidShift: 'Enter a valid start and end time. A shift ends after it starts, at most 24 civil hours later.',
    invalidStore: 'Provide a live GanttStore.',
    invalidTaskSelection: 'Select distinct tasks in the current project.',
    invalidView: 'Choose a supported view.',
    invalidVirtualization: 'Virtualization axes must be booleans.',
    invalidWholeNumber: 'Enter a whole number.',
    licenseVerificationFailed: 'License verification could not finish.',
    linkNeedsTwoTasks: 'Select at least two tasks to link.',
    loadInterval: 'Load interval',
    manual: 'manual',
    manualDate: 'Manual date',
    mergeSplitsBeforeMilestone: 'Merge the task splits before changing the type to Milestone.',
    milestone: 'Milestone',
    month: 'Month',
    name: 'Name',
    newTask: 'New task',
    noAssignments: 'No assignments',
    noCapacity: 'No capacity',
    noDuration: 'no duration',
    noFinish: 'no finish',
    noLinksToRemove: 'The selected tasks have no links to remove.',
    none: 'None',
    noResources: 'No resources',
    noStart: 'no start',
    noWorkResources: 'No work resources',
    overload: 'Overload',
    partial: 'Partial',
    partialData: 'Partial data',
    peak: 'Peak',
    peakUnits: 'Peak units',
    pending: 'Pending',
    physicalCompletion: 'Physical completion',
    plan: 'Plan',
    planDiagnostics: 'Plan diagnostics',
    preparedPrint: 'Prepared Gantt print',
    printTitle: 'Gantt report',
    projectionSourceRequired: 'Provide a source before setting projection.',
    readOnlyPlan: 'This plan is read-only.',
    redo: 'Redo',
    releaseToCreateDependency: 'Release to create dependency.',
    remainingDuration: 'Remaining duration',
    remainingWork: 'Remaining work',
    reportAssignments: 'assignments',
    reportFilteredScope: 'filtered',
    reportForward: 'forward',
    reportLtr: 'ltr',
    reportProjectScope: 'project',
    reportRangeScope: 'range',
    reportResourceLegend: 'Demand: blue | Overload: red',
    reportResources: 'resources',
    reportReverse: 'reverse',
    reportRtl: 'rtl',
    reportSchedule: 'schedule',
    reportScheduleLegend: 'Manual: brown | Auto: blue | Actual: green | Baseline: gray',
    reportSelectionScope: 'selection',
    reportViewportScope: 'viewport',
    resource: 'Resource',
    resourceDiagnostics: 'Resource diagnostics',
    resources: 'Resources',
    resourceViewsNotLoaded: 'Resource views require their optional entry.',
    resourceWorkload: 'Resource workload',
    reversedTaskDates: 'The task finish cannot precede its start.',
    save: 'Save',
    saved: 'Saved',
    scheduled: 'scheduled',
    schedulingBound: 'Scheduling bound',
    seconds: 'seconds',
    selectionCleared: 'Selection cleared',
    splitFirst: 'First split',
    splitSecond: 'Second split',
    staleDependency: 'The plan changed while reviewing this dependency. Review the current tasks and create it again.',
    staleDraft: 'This task changed after editing began. Cancel and reopen the current task before applying this draft.',
    staleGesture: 'The task changed while this gesture was open.',
    staleRecord: 'This record changed after editing began. Keep your draft and reopen the current record before saving.',
    start: 'Start',
    startToFinish: 'Start to finish',
    startToStart: 'Start to start',
    status: 'Status',
    summary: 'Summary',
    task: 'Task',
    taskChangeConflict: 'The current working time or scheduling constraints do not allow this change.',
    taskChangeRejected: 'The task change was rejected or cancelled.',
    taskNotAdded: 'The task could not be added.',
    taskNotVisible: 'The task is excluded by the current projection or expansion.',
    taskOutsideProject: 'The task is not in the current project.',
    tasks: 'Tasks',
    tasksAlreadyLinked: 'These tasks are already linked.',
    timeline: 'Timeline',
    timelineRequired: 'Mount a timeline to reveal this task.',
    timeZone: 'Time zone',
    unchangedTaskDates: 'No date change at this position.',
    undo: 'Undo',
    unscheduled: 'unscheduled',
    unsupported: 'Unsupported',
    warning: 'warning',
    week: 'Week',
    withinCapacity: 'Within capacity',
    work: 'Work',
    workloadDiagnostics: 'Workload diagnostics',

    formatAdditionalDiagnostics: (count, formattedCount) => `${formattedCount} additional ${noun(count, 'diagnostic', 'diagnostics')}.`,
    formatAssignmentUnits: (units) => `Units ${units}`,
    formatCollapseTaskLabel: (task) => `Collapse ${task}`,
    formatColumnWidthLabel: (header) => `${header} width`,
    formatContinuationInstructions: (none) => `Read IDs in order. Each entry lists source chart pages -> linked chart pages. Ranges are inclusive. ${none} means no other chart page.`,
    formatContinuationReference: (source, linkedPages) => `${source} -> ${linkedPages}`,
    formatContinuationTitle: (page) => `Dependency continuations | Page ${page}`,
    formatDeletedTasks: (count, formattedCount) => `Deleted ${formattedCount} ${noun(count, 'task', 'tasks')}`,
    formatDependencyCheckFailed: (detail) => detail ?? 'The dependency could not be checked.',
    formatDependencyHandleLabel: (action, task) => `${action}: ${task}`,
    formatDependencyLabel: (from, to, relationship) => `${from} \u2192 ${to}, ${relationship}`,
    formatDiagnostic: (diagnostic) => diagnostic.message,
    formatDiagnosticDetails: (message, entities) => [...entities, message].join(': '),
    formatDiagnosticEntity: (kind, identity, name) => (name ? `${name} (${identity})` : `${kind} ${identity}`),
    formatExpandTaskLabel: (task) => `Expand ${task}`,
    formatFieldHint: (label, hint) => `${label} (${hint})`,
    formatFocusAnnouncement: (task, row, rows, column, columns) => `${task}, row ${row} of ${rows}${column === undefined ? '' : `, column ${column} of ${columns}`}`,
    formatGestureDiagnostic: (scope, severity, message, count, formattedCount) => `${scope} ${severity}: ${message}${count > 1 ? ` (${formattedCount} diagnostics)` : ''}`,
    formatGestureMoveComplete: (dateRange, adjustment) => `Moved to ${dateRange}. ${adjustment}`.trim(),
    formatGestureMoveStart: moveStart(),
    formatGesturePreview: (dateRange, message) => [dateRange, message].filter(Boolean).join(' \u00B7 '),
    formatGestureResizeComplete: (dateRange, adjustment) => `Resized to ${dateRange}. ${adjustment}`.trim(),
    formatGestureResizeStart: (name, description) => `Resizing ${name}. ${description}`,
    formatHorizontalScrollLabel: (grid) => `${grid} horizontal scroll`,
    formatIndentedTasks: (count, formattedCount) => `Indented ${formattedCount} ${noun(count, 'task', 'tasks')}`,
    formatInvalidLayout: (detail) => detail ?? 'Invalid layout.',
    formatInvalidProjection: (detail) => detail ?? 'Invalid projection.',
    formatInvalidTaskRefs: (binding) => `${binding} must contain distinct tasks in the selected project.`,
    formatInvalidText: (detail) => detail ?? 'Invalid text overrides.',
    formatLinksCreated: (count, formattedCount) => `Created ${formattedCount} ${noun(count, 'link', 'links')}`,
    formatLinksRemoved: (count, formattedCount) => `Removed ${formattedCount} ${noun(count, 'link', 'links')}`,
    formatNextAppendixPage: (page) => `Next appendix page ${page}`,
    formatOutdentedTasks: (count, formattedCount) => `Outdented ${formattedCount} ${noun(count, 'task', 'tasks')}`,
    formatOverload: (overload, _count, formattedCount) => `${overload} (${formattedCount})`,
    formatOverloadLabel: (overload, _count, formattedCount, resource) => `${overload} (${formattedCount}), select contributing tasks for ${resource}`,
    formatPlanUpdated: (revision) => `Plan updated. Revision ${revision}.`,
    formatPreviousAppendixPage: (page) => `Previous appendix page ${page}`,
    formatQuantityWithUnit: (value, unit) => `${value} ${unit}`,
    formatReportAppendixLink: (legend, page) => `${legend} | Continuations: page ${page}`,
    formatReportFooter: (page, pages, documentId, revision, scope, scale, zone, direction, timeDirection) => `Page ${page}/${pages} | ${documentId} revision ${revision} | ${scope} | scale ${scale} | ${zone} | ${direction} / ${timeDirection}`,
    formatReportLegend: (legend, diagnostics) => `${legend} | ${diagnostics} ${noun(diagnostics, 'diagnostic', 'diagnostics')}`,
    formatReportLinkContinuations: (legend, links) => `${legend} | Links continue: ${links}`,
    formatReportMetric: (metric, value) => `${metric} ${value}`,
    formatReportRange: (firstRow, lastRow, start, end) => `Rows ${firstRow}-${lastRow} | ${start} to ${end}`,
    formatReportTitle: (project, report, diagnosticPlan) => [project, report, diagnosticPlan].filter((part) => part !== undefined).join(' | '),
    formatResourceTimeline: (resources, timeline) => `${resources} / ${timeline}`,
    formatSelectedTasks: (count, formattedCount) => `${formattedCount} ${noun(count, 'task', 'tasks')} selected`,
    formatSkippedHiddenTasks: (count, formattedCount) => `${formattedCount} hidden ${noun(count, 'task', 'tasks')} skipped`,
    formatSummaryProgress: (kind, _progress, formattedProgress) => `${kind}, ${formattedProgress} complete`,
    formatTaskChangeFailed: (detail) => detail ?? 'The task change could not be applied.',
    formatTaskChangeFailure: (message) => `Change not applied. ${message}`,
    formatTaskDateRange: (start, finish) => `${start} \u2013 ${finish}`,
    formatTaskDescription: (name, start, finish, duration, status) => `${name}, ${start} to ${finish}, ${duration}, ${status}`,
    formatTaskDuration: (value, unit) => `${value} ${unit}${value === '1' ? '' : 's'}`,
    formatTaskLabel: (task, schedule) => describeTask(ENGLISH_GANTT_TEXT, task, schedule),
    formatTaskStatus: (status) => statusWord(status),
    formatTimelineTaskLabel: (name, kind, dateRange, duration, status) => [name, kind, dateRange, duration, status].filter(Boolean).join(' \u00B7 '),
    formatUnscheduledTask: (name, status) => `${name} \u00B7 ${status}`,
    formatWorkCapacity: (work, capacity) => `${work} / ${capacity}`
} satisfies GanttText);

const KEYS = Object.keys(ENGLISH_GANTT_TEXT) as readonly (keyof GanttText)[];
const STATUS_KEYS: ReadonlySet<string> = new Set(['scheduled', 'manual', 'unscheduled', 'inactive', 'conflicted', 'unsupported', 'pending']);

/**
 * Resolves the runtime text: the English defaults with the supplied overrides on top. Omitted and `undefined` keys keep the English value.
 * A key that does not exist, a label that is not a string and a callback that is not a function throw `Invalid Gantt text override: <key>`.
 * An overridden status label (`scheduled`, `manual`, ...) also feeds the default `formatTaskStatus`, the default `formatTaskLabel` describes
 * the task with the resolved text, and overriding `start` or `finish` updates the default move announcement. The result is frozen and never
 * touches stored model data.
 */
export function resolveGanttText(overrides?: GanttTextOverrides): Readonly<GanttText> {
    if (overrides === undefined || overrides === null) return ENGLISH_GANTT_TEXT;
    if (typeof overrides !== 'object' || Array.isArray(overrides)) throw new Error('Invalid Gantt text override: overrides must be an object');
    const known = new Set<string>(KEYS);
    const given = overrides as Record<string, unknown>;
    const out: Record<string, unknown> = { ...ENGLISH_GANTT_TEXT };
    for (const [key, value] of Object.entries(given)) {
        const expected = known.has(key) ? typeof (ENGLISH_GANTT_TEXT as unknown as Record<string, unknown>)[key] : undefined;
        if (expected === undefined || (value !== undefined && typeof value !== expected)) throw new Error(`Invalid Gantt text override: ${key}`);
        if (value !== undefined) out[key] = value;
    }
    const has = (key: string): boolean => given[key] !== undefined;
    if (Object.values(given).every((value) => value === undefined)) return ENGLISH_GANTT_TEXT;
    const text = out as unknown as { -readonly [K in keyof GanttText]: GanttText[K] };
    if (!has('formatTaskStatus')) {
        text.formatTaskStatus = (status) => (STATUS_KEYS.has(status) && has(status) ? (out[status] as string) : ENGLISH_GANTT_TEXT.formatTaskStatus(status));
    }
    if (!has('formatTaskLabel')) text.formatTaskLabel = (task, schedule) => describeTask(text, task, schedule);
    if (!has('formatGestureMoveStart') && (has('start') || has('finish'))) text.formatGestureMoveStart = moveStart(has('start') ? text.start : undefined, has('finish') ? text.finish : undefined);
    return Object.freeze(out) as Readonly<GanttText>;
}
