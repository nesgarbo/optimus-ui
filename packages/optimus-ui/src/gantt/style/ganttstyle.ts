import { Injectable } from '@angular/core';
import { style } from '@openng/optimus-ui-styles/gantt';
import { BaseStyle } from '@openng/optimus-ui/base';

/** What the class of a task bar says about it: the kind, how it is painted and where the label sits (the original names each one with a class, there are no data attributes for them). */
export interface GanttTaskbarClassState {
    /** `summary` and `milestone` add a class; an ordinary task adds none. */
    kind?: 'task' | 'summary' | 'milestone';
    /** The task has segments. */
    split?: boolean;
    /** The bar is too short for its label. */
    short?: boolean;
    /** The label is the default text, not a template: `p-gantt-label-plain`. */
    plain?: boolean;
    /** Where the label is drawn: `p-gantt-label-inside` or `p-gantt-label-outside`. */
    placement?: 'inside' | 'outside' | null;
    /** The label is not shown. */
    labelHidden?: boolean;
    /** The label was moved out of the way of the handles. */
    recovered?: boolean;
    /** The bar paints no shell: `taskbarShell="none"`. */
    shellNone?: boolean;
    /** The bar is the source of a move or resize in progress. */
    source?: boolean;
    /** The bar is the target of a dependency drag. */
    linkTarget?: boolean;
    /** The bar is a target the dependency cannot reach. */
    linkInvalidTarget?: boolean;
}

// The original names a part AND its state with a class (`p-gantt-row-selected`, `p-gantt-label-outside`...): there are no `data-*` state attributes. The parts pass their state as
// parameters of `cx()`, and an entry without state is a plain string. The root has no `p-component` class, like the original's.
const classes = {
    root: 'p-gantt-root',
    toolbar: 'p-gantt-toolbar',
    workspace: 'p-gantt-workspace',
    workspaceScroll: 'p-gantt-workspace-scroll',
    grid: ({ collapsed }: { collapsed?: boolean } = {}) => ['p-gantt-grid', { 'p-gantt-grid-collapsed': collapsed }],
    treegrid: 'p-gantt-treegrid',
    headerScroll: 'p-gantt-header-scroll',
    gridHeader: 'p-gantt-grid-header',
    gridScroll: 'p-gantt-grid-scroll',
    gridContent: 'p-gantt-grid-content',
    gridBackground: 'p-gantt-grid-background',
    gridRow: ({ selected }: { selected?: boolean } = {}) => ['p-gantt-grid-row', { 'p-gantt-row-selected': selected }],
    gridCell: ({ lastColumn, locked }: { lastColumn?: boolean; locked?: boolean } = {}) => ['p-gantt-grid-cell', { 'p-gantt-grid-last-column': lastColumn, 'p-gantt-locked': locked }],
    cellContent: ({ name }: { name?: boolean } = {}) => ['p-gantt-cell-content', { 'p-gantt-name-content': name }],
    disclosure: 'p-gantt-disclosure',
    disclosureSpacer: 'p-gantt-disclosure-spacer',
    group: 'p-gantt-group',
    columnResizer: ({ dragging }: { dragging?: boolean } = {}) => ['p-gantt-column-resizer', { 'p-gantt-resizer-dragging': dragging }],
    horizontalScroll: 'p-gantt-horizontal-scroll',
    splitterAnchor: 'p-gantt-splitter-anchor',
    splitter: ({ collapsed, dragging }: { collapsed?: boolean; dragging?: boolean } = {}) => ['p-gantt-splitter', { 'p-gantt-splitter-collapsed': collapsed, 'p-gantt-resizer-dragging': dragging }],
    timeline: ({ linking, linkDragging }: { linking?: boolean; linkDragging?: boolean } = {}) => ['p-gantt-timeline', { 'p-gantt-linking': linking, 'p-gantt-link-dragging': linkDragging }],
    timelineHeader: 'p-gantt-timeline-header',
    timeTier: ({ upper }: { upper?: boolean } = {}) => ['p-gantt-time-tier', upper ? 'p-gantt-upper-tier' : 'p-gantt-lower-tier'],
    timeGroup: 'p-gantt-time-group',
    timeGroupLabel: 'p-gantt-time-group-label',
    timeCell: ({ nonworking }: { nonworking?: boolean } = {}) => ['p-gantt-time-cell', { 'p-gantt-nonworking': nonworking }],
    timeLabel: 'p-gantt-time-label',
    timeCaption: 'p-gantt-time-caption',
    timelineScroll: 'p-gantt-timeline-scroll',
    timelineContent: 'p-gantt-timeline-content',
    timeBackground: 'p-gantt-time-background',
    timelineRow: ({ selected }: { selected?: boolean } = {}) => ['p-gantt-timeline-row', { 'p-gantt-row-selected': selected }],
    unscheduled: 'p-gantt-unscheduled',
    todayLine: 'p-gantt-today-line',
    todayMarker: 'p-gantt-today-marker',
    taskbar: ({ kind, split, short, plain, placement, labelHidden, recovered, shellNone, source, linkTarget, linkInvalidTarget }: GanttTaskbarClassState = {}) => [
        'p-gantt-taskbar',
        {
            'p-gantt-summary': kind === 'summary',
            'p-gantt-milestone': kind === 'milestone',
            'p-gantt-split': split,
            'p-gantt-short': short,
            'p-gantt-taskbar-shell-none': shellNone,
            'p-gantt-label-plain': plain,
            'p-gantt-label-inside': placement === 'inside',
            'p-gantt-label-outside': placement === 'outside',
            'p-gantt-label-hidden': labelHidden,
            'p-gantt-label-recovered': recovered,
            'p-gantt-taskbar-source': source,
            'p-gantt-link-target': linkTarget,
            'p-gantt-link-invalid-target': linkInvalidTarget
        }
    ],
    taskbarPaint: 'p-gantt-taskbar-paint',
    taskbarArtwork: 'p-gantt-taskbar-artwork',
    barShape: ({ segment }: { segment?: boolean } = {}) => ['p-gantt-bar-shape', { 'p-gantt-segment': segment }],
    progress: 'p-gantt-progress',
    taskbarContent: 'p-gantt-taskbar-content',
    taskbarLabel: 'p-gantt-taskbar-label',
    resizeStart: 'p-gantt-resize-start',
    resizeFinish: 'p-gantt-resize-finish',
    linkCreate: ({ edge, reverse }: { edge?: 'start' | 'finish'; reverse?: boolean } = {}) => ['p-gantt-link-create', edge ? `p-gantt-link-create-${edge}` : null, { 'p-gantt-link-create-reverse': reverse }],
    linkIcon: 'p-gantt-link-icon',
    tooltip: ({ builtin }: { builtin?: boolean } = {}) => ['p-gantt-tooltip', { 'p-gantt-default-tooltip': builtin }],
    baselines: 'p-gantt-baselines',
    baseline: 'p-gantt-baseline',
    dependencies: 'p-gantt-dependencies',
    dependency: ({ related }: { related?: boolean } = {}) => ['p-gantt-dependency', { 'p-gantt-related': related }],
    dependencyArrowhead: 'p-gantt-dependency-arrowhead',
    link: 'p-gantt-link',
    linkHit: 'p-gantt-link-hit',
    linkPreview: ({ invalid }: { invalid?: boolean } = {}) => ['p-gantt-link-preview', { 'p-gantt-link-preview-invalid': invalid }],
    linkFeedback: 'p-gantt-link-feedback',
    gestureHandoff: 'p-gantt-gesture-handoff',
    ghostLayer: 'p-gantt-ghost-layer',
    ghost: ({ milestone, invalid }: { milestone?: boolean; invalid?: boolean } = {}) => ['p-gantt-ghost', { 'p-gantt-ghost-milestone': milestone, 'p-gantt-gesture-invalid': invalid }],
    ghostShape: 'p-gantt-ghost-shape',
    ghostName: 'p-gantt-ghost-name',
    ghostTooltip: 'p-gantt-ghost-tooltip',
    snapGuide: 'p-gantt-snap-guide',
    announcement: ({ settled }: { settled?: boolean } = {}) => ['p-gantt-announcement', { 'p-gantt-settled': settled }],
    editor: 'p-gantt-editor',
    nativeForm: 'p-gantt-native-form',
    diagnostics: ({ builtin }: { builtin?: boolean } = {}) => ['p-gantt-diagnostics', { 'p-gantt-default-diagnostics': builtin }],
    diagnosticList: 'p-gantt-diagnostic-list',
    licenseBanner: 'p-gantt-license-banner',
    resourcePanel: 'p-gantt-resource-panel',
    resourceTitle: 'p-gantt-resource-title',
    resourceGroup: 'p-gantt-resource-group',
    resourceHeading: 'p-gantt-resource-heading',
    resourceName: 'p-gantt-resource-name',
    resourceMarker: 'p-gantt-resource-marker',
    resourceTasks: 'p-gantt-resource-tasks',
    resourceTask: 'p-gantt-resource-task',
    resourceEmpty: 'p-gantt-resource-empty',
    assignmentMeta: 'p-gantt-assignment-meta',
    histogram: 'p-gantt-histogram',
    loadHeader: 'p-gantt-load-header',
    loadSummary: 'p-gantt-load-summary',
    loadLegend: 'p-gantt-load-legend',
    loadLegendWork: 'p-gantt-load-legend-work',
    loadLegendCapacity: 'p-gantt-load-legend-capacity',
    loadEffort: 'p-gantt-load-effort',
    loadAvailable: 'p-gantt-load-available',
    loadChart: 'p-gantt-load-chart',
    loadBar: 'p-gantt-load-bar',
    loadPeriod: 'p-gantt-load-period',
    loadStatus: 'p-gantt-load-status',
    loadDrill: 'p-gantt-load-drill',
    loadDiagnostics: 'p-gantt-load-diagnostics',
    overload: 'p-gantt-overload'
};

@Injectable()
export class GanttStyle extends BaseStyle {
    // The camel case name is the key of the preset (`components.gantt`) and the prefix of the tokens: --p-gantt-*.
    name = 'gantt';

    style = style;

    classes: Record<string, unknown> = classes;
}

/**
 *
 * Gantt plans tasks on a timeline: a Grid of tasks beside a Timeline of bars, with dependencies, calendars, resources and editing. The classes name the parts of the DOM of the original
 * (`p-gantt-*`) and their states.
 *
 * [Live Demo](https://optimus.openng.org/gantt/)
 *
 * @module ganttstyle
 *
 */
export enum GanttClasses {
    /** Class name of the root, `<p-gantt-root>` */
    root = 'p-gantt-root',
    /** Class name of the toolbar, `<p-gantt-toolbar>` */
    toolbar = 'p-gantt-toolbar',
    /** Class name of the workspace, `<p-gantt-workspace>` */
    workspace = 'p-gantt-workspace',
    /** Class name of the one scroll box of the workspace, a grid of grid pane, splitter and timeline pane */
    workspaceScroll = 'p-gantt-workspace-scroll',
    /** Class name of the Grid pane, `<p-gantt-grid>` */
    grid = 'p-gantt-grid',
    /** Class name of the `role="treegrid"` of the Grid pane */
    treegrid = 'p-gantt-treegrid',
    /** Class name of the clipped scroller of a pane header */
    headerScroll = 'p-gantt-header-scroll',
    /** Class name of the header row of the Grid */
    gridHeader = 'p-gantt-grid-header',
    /** Class name of the body scroller of the Grid */
    gridScroll = 'p-gantt-grid-scroll',
    /** Class name of the sized content box of the Grid body */
    gridContent = 'p-gantt-grid-content',
    /** Class name of the decorative column backgrounds of the Grid body */
    gridBackground = 'p-gantt-grid-background',
    /** Class name of a task row of the Grid */
    gridRow = 'p-gantt-grid-row',
    /** Class name of a header or body cell of the Grid */
    gridCell = 'p-gantt-grid-cell',
    /** Class name of the content box of a Grid cell */
    cellContent = 'p-gantt-cell-content',
    /** Class name of the expand/collapse button of a summary row */
    disclosure = 'p-gantt-disclosure',
    /** Class name of the placeholder that keeps leaf rows aligned with their summaries */
    disclosureSpacer = 'p-gantt-disclosure-spacer',
    /** Class name of the caption of a grouped value in a cell */
    group = 'p-gantt-group',
    /** Class name of the width separator at the end of a column header */
    columnResizer = 'p-gantt-column-resizer',
    /** Class name of the horizontal scrollbar of a pane */
    horizontalScroll = 'p-gantt-horizontal-scroll',
    /** Class name of the zero size sticky anchor of the splitter */
    splitterAnchor = 'p-gantt-splitter-anchor',
    /** Class name of the Grid width separator between the panes */
    splitter = 'p-gantt-splitter',
    /** Class name of the Timeline pane, `<p-gantt-timeline>` */
    timeline = 'p-gantt-timeline',
    /** Class name of the two tier header of the Timeline */
    timelineHeader = 'p-gantt-timeline-header',
    /** Class name of a tier of the Timeline header */
    timeTier = 'p-gantt-time-tier',
    /** Class name of a group cell of the upper tier */
    timeGroup = 'p-gantt-time-group',
    /** Class name of the sticky label of a group cell */
    timeGroupLabel = 'p-gantt-time-group-label',
    /** Class name of an interval cell of the lower tier and of the time background */
    timeCell = 'p-gantt-time-cell',
    /** Class name of the label box of an interval cell */
    timeLabel = 'p-gantt-time-label',
    /** Class name of the text of a header cell */
    timeCaption = 'p-gantt-time-caption',
    /** Class name of the body scroller of the Timeline (`container: gantt-timeline-paint`) */
    timelineScroll = 'p-gantt-timeline-scroll',
    /** Class name of the sized content box of the Timeline body */
    timelineContent = 'p-gantt-timeline-content',
    /** Class name of the decorative interval cells behind the rows */
    timeBackground = 'p-gantt-time-background',
    /** Class name of a task row of the Timeline, `<p-gantt-timeline-row>` */
    timelineRow = 'p-gantt-timeline-row',
    /** Class name of the placeholder of a task without a schedule */
    unscheduled = 'p-gantt-unscheduled',
    /** Class name of the line at the reference instant */
    todayLine = 'p-gantt-today-line',
    /** Class name of the marker at the foot of the header at the reference instant */
    todayMarker = 'p-gantt-today-marker',
    /** Class name of a task bar */
    taskbar = 'p-gantt-taskbar',
    /** Class name of the paint box of a bar with custom artwork */
    taskbarPaint = 'p-gantt-taskbar-paint',
    /** Class name of the artwork projected into a bar */
    taskbarArtwork = 'p-gantt-taskbar-artwork',
    /** Class name of the painted shape of a bar or of one of its segments */
    barShape = 'p-gantt-bar-shape',
    /** Class name of the completed part of a bar shape */
    progress = 'p-gantt-progress',
    /** Class name of the label box of a bar */
    taskbarContent = 'p-gantt-taskbar-content',
    /** Class name of the label text of a bar */
    taskbarLabel = 'p-gantt-taskbar-label',
    /** Class name of the start resize handle of a bar */
    resizeStart = 'p-gantt-resize-start',
    /** Class name of the finish resize handle of a bar */
    resizeFinish = 'p-gantt-resize-finish',
    /** Class name of a dependency handle beside a bar */
    linkCreate = 'p-gantt-link-create',
    /** Class name of the plus icon of a dependency handle */
    linkIcon = 'p-gantt-link-icon',
    /** Class name of the tooltip of a bar (`data-slot="gantt-task-tooltip"`) */
    tooltip = 'p-gantt-tooltip',
    /** Class name of the stack of baseline marks of a row */
    baselines = 'p-gantt-baselines',
    /** Class name of a baseline mark */
    baseline = 'p-gantt-baseline',
    /** Class name of the SVG layer of dependency paths */
    dependencies = 'p-gantt-dependencies',
    /** Class name of the `<g>` of one dependency */
    dependency = 'p-gantt-dependency',
    /** Class name of the shared arrowhead marker */
    dependencyArrowhead = 'p-gantt-dependency-arrowhead',
    /** Class name of the visible, focusable path of a dependency */
    link = 'p-gantt-link',
    /** Class name of the wide transparent hit path of a dependency */
    linkHit = 'p-gantt-link-hit',
    /** Class name of the preview path while a dependency is dragged */
    linkPreview = 'p-gantt-link-preview',
    /** Class name of the status box of a dependency drag */
    linkFeedback = 'p-gantt-link-feedback',
    /** Class name of the box that hands a gesture over to the editor */
    gestureHandoff = 'p-gantt-gesture-handoff',
    /** Class name of the layer of drag ghosts, `<p-gantt-task-ghost>` */
    ghostLayer = 'p-gantt-ghost-layer',
    /** Class name of the ghost of the bar being moved or resized */
    ghost = 'p-gantt-ghost',
    /** Class name of the painted shape of a ghost */
    ghostShape = 'p-gantt-ghost-shape',
    /** Class name of the name of a ghost */
    ghostName = 'p-gantt-ghost-name',
    /** Class name of the date tooltip of a ghost */
    ghostTooltip = 'p-gantt-ghost-tooltip',
    /** Class name of the dashed guide of a snap */
    snapGuide = 'p-gantt-snap-guide',
    /** Class name of the visually hidden live region */
    announcement = 'p-gantt-announcement',
    /** Class name of the editor outlet, `<p-gantt-editor>` */
    editor = 'p-gantt-editor',
    /** Class name of the built-in form of the editor */
    nativeForm = 'p-gantt-native-form',
    /** Class name of the diagnostics region, `<p-gantt-diagnostics>` */
    diagnostics = 'p-gantt-diagnostics',
    /** Class name of the list of diagnostics */
    diagnosticList = 'p-gantt-diagnostic-list',
    /** Class name of the license banner */
    licenseBanner = 'p-gantt-license-banner',
    /** Class name of the resource panel, `<p-gantt-resource-panel>` */
    resourcePanel = 'p-gantt-resource-panel',
    /** Class name of the heading of the resource panel and the workload */
    resourceTitle = 'p-gantt-resource-title',
    /** Class name of the box of one resource */
    resourceGroup = 'p-gantt-resource-group',
    /** Class name of the heading row of a resource */
    resourceHeading = 'p-gantt-resource-heading',
    /** Class name of the button that names a resource */
    resourceName = 'p-gantt-resource-name',
    /** Class name of the colored dot before a name */
    resourceMarker = 'p-gantt-resource-marker',
    /** Class name of the list of the tasks of a resource */
    resourceTasks = 'p-gantt-resource-tasks',
    /** Class name of the button of one assigned task */
    resourceTask = 'p-gantt-resource-task',
    /** Class name of the empty message of the resource panel */
    resourceEmpty = 'p-gantt-resource-empty',
    /** Class name of the units and effort of an assignment */
    assignmentMeta = 'p-gantt-assignment-meta',
    /** Class name of the resource workload table, `<p-gantt-histogram>` */
    histogram = 'p-gantt-histogram',
    /** Class name of the header of the workload */
    loadHeader = 'p-gantt-load-header',
    /** Class name of the summary list of the workload */
    loadSummary = 'p-gantt-load-summary',
    /** Class name of the legend of the workload */
    loadLegend = 'p-gantt-load-legend',
    /** Class name of the work swatch */
    loadLegendWork = 'p-gantt-load-legend-work',
    /** Class name of the capacity swatch */
    loadLegendCapacity = 'p-gantt-load-legend-capacity',
    /** Class name of the work of an interval */
    loadEffort = 'p-gantt-load-effort',
    /** Class name of the capacity of an interval */
    loadAvailable = 'p-gantt-load-available',
    /** Class name of the little bar chart of an interval */
    loadChart = 'p-gantt-load-chart',
    /** Class name of the work bar of the chart */
    loadBar = 'p-gantt-load-bar',
    /** Class name of the period of an interval */
    loadPeriod = 'p-gantt-load-period',
    /** Class name of the status of an interval */
    loadStatus = 'p-gantt-load-status',
    /** Class name of the button that selects the tasks behind an overload */
    loadDrill = 'p-gantt-load-drill',
    /** Class name of the diagnostics of the workload */
    loadDiagnostics = 'p-gantt-load-diagnostics',
    /** Class name of a workload row whose work exceeds its capacity */
    overload = 'p-gantt-overload',
    /** State class `p-gantt-label-plain`, set on the element of the part that names it */
    labelPlain = 'p-gantt-label-plain',
    /** State class `p-gantt-label-inside`, set on the element of the part that names it */
    labelInside = 'p-gantt-label-inside',
    /** State class `p-gantt-label-outside`, set on the element of the part that names it */
    labelOutside = 'p-gantt-label-outside',
    /** State class `p-gantt-label-hidden`, set on the element of the part that names it */
    labelHidden = 'p-gantt-label-hidden',
    /** State class `p-gantt-label-recovered`, set on the element of the part that names it */
    labelRecovered = 'p-gantt-label-recovered',
    /** State class `p-gantt-summary`, set on the element of the part that names it */
    summary = 'p-gantt-summary',
    /** State class `p-gantt-milestone`, set on the element of the part that names it */
    milestone = 'p-gantt-milestone',
    /** State class `p-gantt-split`, set on the element of the part that names it */
    split = 'p-gantt-split',
    /** State class `p-gantt-short`, set on the element of the part that names it */
    short = 'p-gantt-short',
    /** State class `p-gantt-taskbar-shell-none`, set on the element of the part that names it */
    taskbarShellNone = 'p-gantt-taskbar-shell-none',
    /** State class `p-gantt-taskbar-source`, set on the element of the part that names it */
    taskbarSource = 'p-gantt-taskbar-source',
    /** State class `p-gantt-link-target`, set on the element of the part that names it */
    linkTarget = 'p-gantt-link-target',
    /** State class `p-gantt-link-invalid-target`, set on the element of the part that names it */
    linkInvalidTarget = 'p-gantt-link-invalid-target',
    /** State class `p-gantt-link-create-start`, set on the element of the part that names it */
    linkCreateStart = 'p-gantt-link-create-start',
    /** State class `p-gantt-link-create-finish`, set on the element of the part that names it */
    linkCreateFinish = 'p-gantt-link-create-finish',
    /** State class `p-gantt-link-create-reverse`, set on the element of the part that names it */
    linkCreateReverse = 'p-gantt-link-create-reverse',
    /** State class `p-gantt-upper-tier`, set on the element of the part that names it */
    upperTier = 'p-gantt-upper-tier',
    /** State class `p-gantt-lower-tier`, set on the element of the part that names it */
    lowerTier = 'p-gantt-lower-tier',
    /** State class `p-gantt-nonworking`, set on the element of the part that names it */
    nonworking = 'p-gantt-nonworking',
    /** State class `p-gantt-row-selected`, set on the element of the part that names it */
    rowSelected = 'p-gantt-row-selected',
    /** State class `p-gantt-grid-last-column`, set on the element of the part that names it */
    gridLastColumn = 'p-gantt-grid-last-column',
    /** State class `p-gantt-locked`, set on the element of the part that names it */
    locked = 'p-gantt-locked',
    /** State class `p-gantt-name-content`, set on the element of the part that names it */
    nameContent = 'p-gantt-name-content',
    /** State class `p-gantt-grid-collapsed`, set on the element of the part that names it */
    gridCollapsed = 'p-gantt-grid-collapsed',
    /** State class `p-gantt-splitter-collapsed`, set on the element of the part that names it */
    splitterCollapsed = 'p-gantt-splitter-collapsed',
    /** State class `p-gantt-resizer-dragging`, set on the element of the part that names it */
    resizerDragging = 'p-gantt-resizer-dragging',
    /** State class `p-gantt-linking`, set on the element of the part that names it */
    linking = 'p-gantt-linking',
    /** State class `p-gantt-link-dragging`, set on the element of the part that names it */
    linkDragging = 'p-gantt-link-dragging',
    /** State class `p-gantt-related`, set on the element of the part that names it */
    related = 'p-gantt-related',
    /** State class `p-gantt-segment`, set on the element of the part that names it */
    segment = 'p-gantt-segment',
    /** State class `p-gantt-link-preview-invalid`, set on the element of the part that names it */
    linkPreviewInvalid = 'p-gantt-link-preview-invalid',
    /** State class `p-gantt-gesture-invalid`, set on the element of the part that names it */
    gestureInvalid = 'p-gantt-gesture-invalid',
    /** State class `p-gantt-ghost-milestone`, set on the element of the part that names it */
    ghostMilestone = 'p-gantt-ghost-milestone',
    /** State class `p-gantt-settled`, set on the element of the part that names it */
    settled = 'p-gantt-settled',
    /** State class `p-gantt-default-tooltip`, set on the element of the part that names it */
    defaultTooltip = 'p-gantt-default-tooltip',
    /** State class `p-gantt-default-diagnostics`, set on the element of the part that names it */
    defaultDiagnostics = 'p-gantt-default-diagnostics'
}

/**
 * The classes of the copied PrimeOne widgets (`gantt-toolbar-ui`, `gantt-task-editor-ui`, `gantt-calendar-editor-ui`, `gantt-resource-editor-ui`...), read off their DOM. They carry
 * no `p-` prefix in the original; the rules for the ones the global stylesheet owns are in the Gantt style, the rest are the component styles of the widgets.
 */
export enum GanttUIClasses {
    /** Class name `gantt-assignment-chevron` of the copied widgets */
    assignmentChevron = 'gantt-assignment-chevron',
    /** Class name `gantt-assignment-expanded` of the copied widgets */
    assignmentExpanded = 'gantt-assignment-expanded',
    /** Class name `gantt-assignment-fields` of the copied widgets */
    assignmentFields = 'gantt-assignment-fields',
    /** Class name `gantt-assignment-section` of the copied widgets */
    assignmentSection = 'gantt-assignment-section',
    /** Class name `gantt-calendar-add-shift` of the copied widgets */
    calendarAddShift = 'gantt-calendar-add-shift',
    /** Class name `gantt-calendar-check` of the copied widgets */
    calendarCheck = 'gantt-calendar-check',
    /** Class name `gantt-calendar-content` of the copied widgets */
    calendarContent = 'gantt-calendar-content',
    /** Class name `gantt-calendar-context` of the copied widgets */
    calendarContext = 'gantt-calendar-context',
    /** Class name `gantt-calendar-copy-confirmation` of the copied widgets */
    calendarCopyConfirmation = 'gantt-calendar-copy-confirmation',
    /** Class name `gantt-calendar-editor` of the copied widgets */
    calendarEditor = 'gantt-calendar-editor',
    /** Class name `gantt-calendar-empty` of the copied widgets */
    calendarEmpty = 'gantt-calendar-empty',
    /** Class name `gantt-calendar-fieldset` of the copied widgets */
    calendarFieldset = 'gantt-calendar-fieldset',
    /** Class name `gantt-calendar-footer` of the copied widgets */
    calendarFooter = 'gantt-calendar-footer',
    /** Class name `gantt-calendar-hours` of the copied widgets */
    calendarHours = 'gantt-calendar-hours',
    /** Class name `gantt-calendar-layout` of the copied widgets */
    calendarLayout = 'gantt-calendar-layout',
    /** Class name `gantt-calendar-native-section-panels` of the copied widgets */
    calendarNativeSectionPanels = 'gantt-calendar-native-section-panels',
    /** Class name `gantt-calendar-native-tab` of the copied widgets */
    calendarNativeTab = 'gantt-calendar-native-tab',
    /** Class name `gantt-calendar-nested` of the copied widgets */
    calendarNested = 'gantt-calendar-nested',
    /** Class name `gantt-calendar-options` of the copied widgets */
    calendarOptions = 'gantt-calendar-options',
    /** Class name `gantt-calendar-overnight` of the copied widgets */
    calendarOvernight = 'gantt-calendar-overnight',
    /** Class name `gantt-calendar-pages` of the copied widgets */
    calendarPages = 'gantt-calendar-pages',
    /** Class name `gantt-calendar-rail` of the copied widgets */
    calendarRail = 'gantt-calendar-rail',
    /** Class name `gantt-calendar-record` of the copied widgets */
    calendarRecord = 'gantt-calendar-record',
    /** Class name `gantt-calendar-rule-actions` of the copied widgets */
    calendarRuleActions = 'gantt-calendar-rule-actions',
    /** Class name `gantt-calendar-shift-button` of the copied widgets */
    calendarShiftButton = 'gantt-calendar-shift-button',
    /** Class name `gantt-calendar-shift-editor` of the copied widgets */
    calendarShiftEditor = 'gantt-calendar-shift-editor',
    /** Class name `gantt-calendar-shift-error` of the copied widgets */
    calendarShiftError = 'gantt-calendar-shift-error',
    /** Class name `gantt-calendar-shift-note` of the copied widgets */
    calendarShiftNote = 'gantt-calendar-shift-note',
    /** Class name `gantt-calendar-shift-options` of the copied widgets */
    calendarShiftOptions = 'gantt-calendar-shift-options',
    /** Class name `gantt-calendar-week` of the copied widgets */
    calendarWeek = 'gantt-calendar-week',
    /** Class name `gantt-calendar-week-add-label` of the copied widgets */
    calendarWeekAddLabel = 'gantt-calendar-week-add-label',
    /** Class name `gantt-create-task-close` of the copied widgets */
    createTaskClose = 'gantt-create-task-close',
    /** Class name `gantt-create-task-feedback` of the copied widgets */
    createTaskFeedback = 'gantt-create-task-feedback',
    /** Class name `gantt-create-task-form` of the copied widgets */
    createTaskForm = 'gantt-create-task-form',
    /** Class name `gantt-create-task-save` of the copied widgets */
    createTaskSave = 'gantt-create-task-save',
    /** Class name `gantt-date-picker-note` of the copied widgets */
    datePickerNote = 'gantt-date-picker-note',
    /** Class name `gantt-dependency-actions` of the copied widgets */
    dependencyActions = 'gantt-dependency-actions',
    /** Class name `gantt-dependency-count` of the copied widgets */
    dependencyCount = 'gantt-dependency-count',
    /** Class name `gantt-dependency-editor` of the copied widgets */
    dependencyEditor = 'gantt-dependency-editor',
    /** Class name `gantt-dependency-header` of the copied widgets */
    dependencyHeader = 'gantt-dependency-header',
    /** Class name `gantt-dependency-heading` of the copied widgets */
    dependencyHeading = 'gantt-dependency-heading',
    /** Class name `gantt-dependency-help` of the copied widgets */
    dependencyHelp = 'gantt-dependency-help',
    /** Class name `gantt-dependency-link` of the copied widgets */
    dependencyLink = 'gantt-dependency-link',
    /** Class name `gantt-dependency-links` of the copied widgets */
    dependencyLinks = 'gantt-dependency-links',
    /** Class name `gantt-dependency-name` of the copied widgets */
    dependencyName = 'gantt-dependency-name',
    /** Class name `gantt-dependency-project` of the copied widgets */
    dependencyProject = 'gantt-dependency-project',
    /** Class name `gantt-dependency-remove` of the copied widgets */
    dependencyRemove = 'gantt-dependency-remove',
    /** Class name `gantt-dependency-summary` of the copied widgets */
    dependencySummary = 'gantt-dependency-summary',
    /** Class name `gantt-editor-action` of the copied widgets */
    editorAction = 'gantt-editor-action',
    /** Class name `gantt-editor-actions` of the copied widgets */
    editorActions = 'gantt-editor-actions',
    /** Class name `gantt-editor-control` of the copied widgets */
    editorControl = 'gantt-editor-control',
    /** Class name `gantt-editor-field` of the copied widgets */
    editorField = 'gantt-editor-field',
    /** Class name `gantt-editor-field-content` of the copied widgets */
    editorFieldContent = 'gantt-editor-field-content',
    /** Class name `gantt-editor-field-label` of the copied widgets */
    editorFieldLabel = 'gantt-editor-field-label',
    /** Class name `gantt-editor-fields` of the copied widgets */
    editorFields = 'gantt-editor-fields',
    /** Class name `gantt-editor-fields-paired` of the copied widgets */
    editorFieldsPaired = 'gantt-editor-fields-paired',
    /** Class name `gantt-editor-fieldset` of the copied widgets */
    editorFieldset = 'gantt-editor-fieldset',
    /** Class name `gantt-editor-footer` of the copied widgets */
    editorFooter = 'gantt-editor-footer',
    /** Class name `gantt-editor-hint` of the copied widgets */
    editorHint = 'gantt-editor-hint',
    /** Class name `gantt-editor-icon` of the copied widgets */
    editorIcon = 'gantt-editor-icon',
    /** Class name `gantt-editor-label` of the copied widgets */
    editorLabel = 'gantt-editor-label',
    /** Class name `gantt-editor-message` of the copied widgets */
    editorMessage = 'gantt-editor-message',
    /** Class name `gantt-editor-message-list` of the copied widgets */
    editorMessageList = 'gantt-editor-message-list',
    /** Class name `gantt-editor-paired-fields` of the copied widgets */
    editorPairedFields = 'gantt-editor-paired-fields',
    /** Class name `gantt-editor-records` of the copied widgets */
    editorRecords = 'gantt-editor-records',
    /** Class name `gantt-editor-tab` of the copied widgets */
    editorTab = 'gantt-editor-tab',
    /** Class name `gantt-editor-unit` of the copied widgets */
    editorUnit = 'gantt-editor-unit',
    /** Class name `gantt-output-controls` of the copied widgets */
    outputControls = 'gantt-output-controls',
    /** Class name `gantt-output-host` of the copied widgets */
    outputHost = 'gantt-output-host',
    /** Class name `gantt-primeone-toolbar` of the copied widgets */
    primeoneToolbar = 'gantt-primeone-toolbar',
    /** Class name `gantt-primeone-toolbar-host` of the copied widgets */
    primeoneToolbarHost = 'gantt-primeone-toolbar-host',
    /** Class name `gantt-resource-add-period` of the copied widgets */
    resourceAddPeriod = 'gantt-resource-add-period',
    /** Class name `gantt-resource-assignment-actions` of the copied widgets */
    resourceAssignmentActions = 'gantt-resource-assignment-actions',
    /** Class name `gantt-resource-chevron` of the copied widgets */
    resourceChevron = 'gantt-resource-chevron',
    /** Class name `gantt-resource-content` of the copied widgets */
    resourceContent = 'gantt-resource-content',
    /** Class name `gantt-resource-editor` of the copied widgets */
    resourceEditor = 'gantt-resource-editor',
    /** Class name `gantt-resource-editor-footer` of the copied widgets */
    resourceEditorFooter = 'gantt-resource-editor-footer',
    /** Class name `gantt-resource-editor-heading` of the copied widgets */
    resourceEditorHeading = 'gantt-resource-editor-heading',
    /** Class name `gantt-resource-editor-panel` of the copied widgets */
    resourceEditorPanel = 'gantt-resource-editor-panel',
    /** Class name `gantt-resource-editor-panels` of the copied widgets */
    resourceEditorPanels = 'gantt-resource-editor-panels',
    /** Class name `gantt-resource-editor-tab` of the copied widgets */
    resourceEditorTab = 'gantt-resource-editor-tab',
    /** Class name `gantt-resource-editor-tabs` of the copied widgets */
    resourceEditorTabs = 'gantt-resource-editor-tabs',
    /** Class name `gantt-resource-empty` of the copied widgets */
    resourceEmpty = 'gantt-resource-empty',
    /** Class name `gantt-resource-footer` of the copied widgets */
    resourceFooter = 'gantt-resource-footer',
    /** Class name `gantt-resource-quantity-unit` of the copied widgets */
    resourceQuantityUnit = 'gantt-resource-quantity-unit',
    /** Class name `gantt-resource-record` of the copied widgets */
    resourceRecord = 'gantt-resource-record',
    /** Class name `gantt-resource-record-fields` of the copied widgets */
    resourceRecordFields = 'gantt-resource-record-fields',
    /** Class name `gantt-resource-record-name` of the copied widgets */
    resourceRecordName = 'gantt-resource-record-name',
    /** Class name `gantt-resource-subheading` of the copied widgets */
    resourceSubheading = 'gantt-resource-subheading',
    /** Class name `gantt-resource-update` of the copied widgets */
    resourceUpdate = 'gantt-resource-update',
    /** Class name `gantt-task-columns` of the copied widgets */
    taskColumns = 'gantt-task-columns',
    /** Class name `gantt-task-editor-nested-panel` of the copied widgets */
    taskEditorNestedPanel = 'gantt-task-editor-nested-panel',
    /** Class name `gantt-task-editor-panel` of the copied widgets */
    taskEditorPanel = 'gantt-task-editor-panel',
    /** Class name `gantt-task-editor-panels` of the copied widgets */
    taskEditorPanels = 'gantt-task-editor-panels',
    /** Class name `gantt-task-editor-tabs` of the copied widgets */
    taskEditorTabs = 'gantt-task-editor-tabs',
    /** Class name `gantt-task-field-wide` of the copied widgets */
    taskFieldWide = 'gantt-task-field-wide',
    /** Class name `gantt-task-general` of the copied widgets */
    taskGeneral = 'gantt-task-general',
    /** Class name `gantt-task-notes-option` of the copied widgets */
    taskNotesOption = 'gantt-task-notes-option',
    /** Class name `gantt-task-protected-fields` of the copied widgets */
    taskProtectedFields = 'gantt-task-protected-fields',
    /** Class name `gantt-task-protected-record` of the copied widgets */
    taskProtectedRecord = 'gantt-task-protected-record',
    /** Class name `gantt-task-protected-summary` of the copied widgets */
    taskProtectedSummary = 'gantt-task-protected-summary',
    /** Class name `gantt-task-quantity` of the copied widgets */
    taskQuantity = 'gantt-task-quantity',
    /** Class name `gantt-task-reference` of the copied widgets */
    taskReference = 'gantt-task-reference',
    /** Class name `gantt-task-reference-value` of the copied widgets */
    taskReferenceValue = 'gantt-task-reference-value',
    /** Class name `gantt-task-resource-fields` of the copied widgets */
    taskResourceFields = 'gantt-task-resource-fields',
    /** Class name `gantt-task-scheduling-tab` of the copied widgets */
    taskSchedulingTab = 'gantt-task-scheduling-tab',
    /** Class name `gantt-task-scheduling-tabs` of the copied widgets */
    taskSchedulingTabs = 'gantt-task-scheduling-tabs',
    /** Class name `gantt-task-section-error` of the copied widgets */
    taskSectionError = 'gantt-task-section-error',
    /** Class name `gantt-task-segment` of the copied widgets */
    taskSegment = 'gantt-task-segment',
    /** Class name `gantt-task-segment-actions` of the copied widgets */
    taskSegmentActions = 'gantt-task-segment-actions',
    /** Class name `gantt-task-segments` of the copied widgets */
    taskSegments = 'gantt-task-segments',
    /** Class name `gantt-toolbar-dialog-feedback` of the copied widgets */
    toolbarDialogFeedback = 'gantt-toolbar-dialog-feedback',
    /** Class name `gantt-toolbar-feedback` of the copied widgets */
    toolbarFeedback = 'gantt-toolbar-feedback',
    /** Class name `gantt-toolbar-feedback-active` of the copied widgets */
    toolbarFeedbackActive = 'gantt-toolbar-feedback-active',
    /** Class name `gantt-toolbar-feedback-messages` of the copied widgets */
    toolbarFeedbackMessages = 'gantt-toolbar-feedback-messages',
    /** Class name `gantt-toolbar-history` of the copied widgets */
    toolbarHistory = 'gantt-toolbar-history',
    /** Class name `gantt-toolbar-icon` of the copied widgets */
    toolbarIcon = 'gantt-toolbar-icon',
    /** Class name `gantt-toolbar-icon-redo` of the copied widgets */
    toolbarIconRedo = 'gantt-toolbar-icon-redo',
    /** Class name `gantt-toolbar-label` of the copied widgets */
    toolbarLabel = 'gantt-toolbar-label',
    /** Class name `gantt-toolbar-message-list` of the copied widgets */
    toolbarMessageList = 'gantt-toolbar-message-list',
    /** Class name `gantt-toolbar-more` of the copied widgets */
    toolbarMore = 'gantt-toolbar-more',
    /** Class name `gantt-toolbar-tab` of the copied widgets */
    toolbarTab = 'gantt-toolbar-tab',
    /** Class name `gantt-toolbar-tab-panels` of the copied widgets */
    toolbarTabPanels = 'gantt-toolbar-tab-panels',
    /** Class name `gantt-toolbar-tool-field` of the copied widgets */
    toolbarToolField = 'gantt-toolbar-tool-field',
    /** Class name `gantt-toolbar-tool-field-fluid` of the copied widgets */
    toolbarToolFieldFluid = 'gantt-toolbar-tool-field-fluid',
    /** Class name `gantt-toolbar-tool-row` of the copied widgets */
    toolbarToolRow = 'gantt-toolbar-tool-row',
    /** Class name `gantt-toolbar-tool-section` of the copied widgets */
    toolbarToolSection = 'gantt-toolbar-tool-section',
    /** Class name `gantt-toolbar-view-select` of the copied widgets */
    toolbarViewSelect = 'gantt-toolbar-view-select'
}
