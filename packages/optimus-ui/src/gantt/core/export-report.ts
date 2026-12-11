/**
 * The report model of visual output: option resolution, the rows of each report and scope, their cell text, and the checks on the
 * accepted schedule. The result feeds the layout in `export.ts`. Pure TypeScript.
 */
import type {
    GanttAssetSource,
    GanttColumn,
    GanttExportContext,
    GanttExportOptions,
    GanttExportRepresentation,
    GanttFilter,
    GanttProjection,
    GanttReadonly,
    GanttResourceExportRepresentation,
    GanttResourceRecord,
    GanttSnapshot,
    GanttTaskRecord,
    GanttTaskSchedule
} from '@openng/optimus-ui/types/gantt';
import { instantMs, stop, type LossLedger } from './io-util';
import { formatGanttQuantity } from './quantity';
import { parseFont, type FontInfo } from './export-font';
import { ENGLISH_GANTT_TEXT } from './text';

export const MM_TO_PX = 96 / 25.4;
export const PAPER_MM = { a4: { height: 210, width: 297 }, letter: { height: 215.9, width: 279.4 } } as const;

export type ReportKind = 'schedule' | 'resources' | 'assignments';
export type Format = 'svg' | 'png' | 'jpeg' | 'pdf';

export interface ResolvedColumn {
    readonly column: GanttColumn;
    readonly width: number;
}

export interface Resolved {
    readonly accepted: readonly string[];
    readonly allowDiagnosticPlan: boolean;
    readonly assets: ReadonlyMap<string, GanttAssetSource>;
    readonly background: string | null;
    readonly baselines: readonly string[];
    readonly bindings: { readonly cells: ReadonlyMap<string, string>; readonly resource: string | null; readonly taskbar: string | null };
    readonly columns: readonly ResolvedColumn[];
    readonly direction: 'ltr' | 'rtl';
    readonly explicitColumns: boolean;
    readonly fitWidthPages: number | null;
    readonly fonts: ReadonlyMap<string, FontInfo>;
    readonly format: Format;
    readonly jpegQuality: number;
    readonly locale: string;
    readonly margins: { readonly bottom: number; readonly left: number; readonly right: number; readonly top: number };
    readonly maxPages: number;
    readonly maxRasterPixels: number;
    readonly orientation: 'landscape' | 'portrait';
    readonly page: { readonly height: number; readonly width: number };
    readonly pixelRatio: number;
    readonly primary: FontInfo;
    readonly bold: FontInfo;
    readonly report: ReportKind;
    readonly representations: ReadonlyMap<string, GanttExportRepresentation>;
    readonly resourceRepresentations: ReadonlyMap<string, GanttResourceExportRepresentation>;
    readonly rowHeight: number;
    readonly scale: number;
    readonly scope: NonNullable<GanttExportOptions['scope']>;
    readonly timeCellWidth: number;
    readonly timeDirection: 'forward' | 'reverse';
    readonly zone: string;
}

const positive = (value: unknown, name: string): number => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) stop('export-option-invalid', `${name} must be a positive finite number.`, { category: 'format', path: `$.${name}` });
    return value;
};

const isZone = (zone: unknown): zone is string => {
    if (typeof zone !== 'string' || zone === '') return false;
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: zone });
        return true;
    } catch {
        return false;
    }
};

export const DEFAULT_COLUMNS: readonly GanttColumn[] = [
    { header: ENGLISH_GANTT_TEXT.name, id: 'name', value: { field: 'name', kind: 'builtin' } },
    { header: ENGLISH_GANTT_TEXT.start, id: 'start', value: { field: 'start', kind: 'builtin' } },
    { header: ENGLISH_GANTT_TEXT.finish, id: 'finish', value: { field: 'finish', kind: 'builtin' } },
    { header: ENGLISH_GANTT_TEXT.duration, id: 'duration', value: { field: 'duration', kind: 'builtin' } }
];

/** The four report-specific default columns of the resource and assignment reports. Their ids select the cell content. */
export const RESOURCE_COLUMNS: readonly GanttColumn[] = [
    { header: ENGLISH_GANTT_TEXT.resource, id: 'resource-name', value: { field: 'name', kind: 'builtin' }, width: 240 },
    { header: 'Kind', id: 'resource-kind', value: { field: 'name', kind: 'builtin' }, width: 120 },
    { header: ENGLISH_GANTT_TEXT.capacity, id: 'resource-capacity', value: { field: 'name', kind: 'builtin' }, width: 120 },
    { header: 'Peak load', id: 'resource-peak', value: { field: 'name', kind: 'builtin' }, width: 160 }
];

export const ASSIGNMENT_COLUMNS: readonly GanttColumn[] = [
    { header: ENGLISH_GANTT_TEXT.task, id: 'assignment-task', value: { field: 'name', kind: 'builtin' }, width: 240 },
    { header: ENGLISH_GANTT_TEXT.resource, id: 'assignment-resource', value: { field: 'name', kind: 'builtin' }, width: 180 },
    { header: 'Units', id: 'assignment-units', value: { field: 'name', kind: 'builtin' }, width: 100 },
    { header: ENGLISH_GANTT_TEXT.work, id: 'assignment-work', value: { field: 'name', kind: 'builtin' }, width: 140 }
];

const defaultWidth = (column: GanttColumn): number => (column.value.kind === 'builtin' && column.value.field === 'name' ? 240 : 160);

/** Validates every option and resolves its default. Throws a diagnostic (through `stop`) for the first invalid one. */
export function resolveOptions(options: GanttExportOptions | Omit<GanttExportOptions, 'format'>, format: Format, source: GanttReadonly<GanttExportContext> | undefined): Resolved {
    const raw = options as GanttExportOptions;
    if (typeof options !== 'object' || options === null) stop('export-option-invalid', 'Export options are an object.', { category: 'format' });
    if (!['svg', 'png', 'jpeg', 'pdf'].includes(format)) stop('export-option-invalid', 'format is svg, png, jpeg or pdf.', { category: 'format', path: '$.format' });
    if (!isZone(raw.zone)) stop('invalid-zone', raw.zone === undefined ? 'zone is required and is never inferred.' : `"${String(raw.zone)}" is not a valid IANA timezone.`, { category: 'format', path: '$.zone' });
    const locale = raw.locale ?? 'en-US';
    try {
        Intl.getCanonicalLocales(locale);
    } catch {
        stop('export-option-invalid', `"${locale}" is not a valid locale.`, { category: 'format', path: '$.locale' });
    }
    if (raw.scale !== undefined && raw.fitWidthPages !== undefined) stop('export-option-invalid', 'scale and fitWidthPages cannot be combined.', { category: 'format', path: '$.scale' });
    const scale = raw.scale === undefined ? 1 : positive(raw.scale, 'scale');
    let fitWidthPages: number | null = null;
    if (raw.fitWidthPages !== undefined) {
        if (!Number.isSafeInteger(raw.fitWidthPages) || raw.fitWidthPages <= 0) stop('export-option-invalid', 'fitWidthPages must be a positive integer.', { category: 'format', path: '$.fitWidthPages' });
        fitWidthPages = raw.fitWidthPages;
    }
    const m = raw.marginsMm ?? { bottom: 12, left: 12, right: 12, top: 12 };
    for (const edge of ['bottom', 'left', 'right', 'top'] as const) {
        const value = (m as Record<string, unknown>)[edge];
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) stop('export-option-invalid', `marginsMm.${edge} must be a nonnegative finite number.`, { category: 'format', path: `$.marginsMm.${edge}` });
    }
    const orientation = raw.orientation ?? 'landscape';
    if (orientation !== 'landscape' && orientation !== 'portrait') stop('export-option-invalid', 'orientation is landscape or portrait.', { category: 'format', path: '$.orientation' });
    const paper = raw.paper ?? 'a4';
    if (paper !== 'a4' && paper !== 'letter') stop('export-option-invalid', 'paper is a4 or letter.', { category: 'format', path: '$.paper' });
    const size = PAPER_MM[paper];
    const page = orientation === 'landscape' ? { height: size.height * MM_TO_PX, width: size.width * MM_TO_PX } : { height: size.width * MM_TO_PX, width: size.height * MM_TO_PX };
    const margins = { bottom: m.bottom * MM_TO_PX, left: m.left * MM_TO_PX, right: m.right * MM_TO_PX, top: m.top * MM_TO_PX };
    if (margins.left + margins.right >= page.width - 40 || margins.top + margins.bottom >= page.height - 120) stop('export-option-invalid', 'The margins leave no room on the page.', { category: 'format', path: '$.marginsMm' });
    const jpegQuality = raw.jpegQuality === undefined ? 0.92 : raw.jpegQuality;
    if (typeof jpegQuality !== 'number' || !(jpegQuality > 0 && jpegQuality <= 1)) stop('export-option-invalid', 'jpegQuality is in (0, 1].', { category: 'format', path: '$.jpegQuality' });
    const limit = (value: unknown, name: string, fallback: number): number => {
        if (value === undefined) return fallback;
        if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) stop('export-option-invalid', `${name} must be a positive safe integer.`, { category: 'format', path: `$.${name}` });
        return value;
    };
    const report = raw.report ?? 'schedule';
    if (report !== 'schedule' && report !== 'resources' && report !== 'assignments') stop('export-option-invalid', 'report is schedule, resources or assignments.', { category: 'format', path: '$.report' });
    const direction = raw.direction ?? 'ltr';
    const timeDirection = raw.timeDirection ?? 'forward';
    if (direction !== 'ltr' && direction !== 'rtl') stop('export-option-invalid', 'direction is ltr or rtl.', { category: 'format', path: '$.direction' });
    if (timeDirection !== 'forward' && timeDirection !== 'reverse') stop('export-option-invalid', 'timeDirection is forward or reverse.', { category: 'format', path: '$.timeDirection' });
    if (raw.network && raw.network.kind !== 'disabled' && raw.network.kind !== 'allow-list') stop('export-option-invalid', 'network is disabled or an allow-list.', { category: 'format', path: '$.network' });

    // Fonts: explicit, static TrueType, embedding permitted.
    if (!raw.fonts || raw.fonts.length === 0) stop('font-missing', 'Supply explicit embeddable static TrueType font bytes. PDF never loads a platform or network font.', { category: 'format', path: '$.fonts' });
    const fonts = new Map<string, FontInfo>();
    raw.fonts.forEach((source, index) => {
        if (fonts.has(source.id)) stop('export-font-duplicate', `Font id "${source.id}" is used twice.`, { category: 'format', path: `$.fonts[${index}].id` });
        fonts.set(source.id, parseFont(source, `$.fonts[${index}]`));
    });
    const all = [...fonts.values()];
    const primary = all.find((font) => font.weight === 400 && !font.italic) ?? (all[0] as FontInfo);
    const bold = all.find((font) => font.weight >= 600 && !font.italic) ?? primary;
    const assets = new Map<string, GanttAssetSource>();
    for (const asset of raw.assets ?? []) {
        if (assets.has(asset.id)) stop('export-asset-duplicate', `Asset id "${asset.id}" is used twice.`, { category: 'format', path: '$.assets' });
        assets.set(asset.id, asset);
    }

    // Representations and bindings.
    const representations = new Map<string, GanttExportRepresentation>();
    for (const representation of raw.representations ?? []) {
        if (representations.has(representation.id) || typeof representation.render !== 'function')
            stop('export-representation-invalid', `Representation "${representation.id}" is duplicated or has no render function.`, { category: 'format', path: '$.representations' });
        representations.set(representation.id, representation);
    }
    const resourceRepresentations = new Map<string, GanttResourceExportRepresentation>();
    for (const representation of raw.resourceRepresentations ?? []) {
        if (resourceRepresentations.has(representation.id) || typeof representation.render !== 'function')
            stop('export-representation-invalid', `Resource representation "${representation.id}" is duplicated or has no render function.`, { category: 'format', path: '$.resourceRepresentations' });
        resourceRepresentations.set(representation.id, representation);
    }
    const cells = new Map<string, string>();
    let taskbar: string | null = null;
    let resourceBinding: string | null = null;
    if (raw.content) {
        for (const cell of raw.content.cells ?? []) {
            if (cells.has(cell.columnId)) stop('export-binding-duplicate', `Column "${cell.columnId}" is bound twice.`, { category: 'format', path: '$.content.cells' });
            cells.set(cell.columnId, cell.representationId);
        }
        taskbar = raw.content.taskbar ?? null;
        resourceBinding = raw.content.resource ?? null;
    } else if (source) {
        for (const cell of source.bindings.cells) if (cell.representationId) cells.set(cell.columnId, cell.representationId);
        const bar = source.bindings.taskbars.find((entry) => entry.representationId);
        taskbar = bar?.representationId ?? null;
        resourceBinding = source.bindings.resources.find((entry) => entry.representationId)?.representationId ?? null;
    }
    for (const id of cells.values()) if (!representations.has(id)) stop('export-representation-unknown', `Representation "${id}" is bound but not supplied.`, { category: 'format', path: '$.content.cells' });
    if (taskbar !== null && !representations.has(taskbar)) stop('export-representation-unknown', `Representation "${taskbar}" is bound to the task bars but not supplied.`, { category: 'format', path: '$.content.taskbar' });
    if (resourceBinding !== null && !resourceRepresentations.has(resourceBinding)) stop('export-representation-unknown', `Resource representation "${resourceBinding}" is bound but not supplied.`, { category: 'format', path: '$.content.resource' });

    // Columns.
    let columns: readonly GanttColumn[];
    const explicit = raw.columns !== undefined;
    if (raw.columns !== undefined) columns = raw.columns;
    else if (report === 'resources') columns = RESOURCE_COLUMNS;
    else if (report === 'assignments') columns = ASSIGNMENT_COLUMNS;
    else columns = source ? source.columns : DEFAULT_COLUMNS;
    const seen = new Set<string>();
    const resolvedColumns = columns.map((column, index) => {
        if (!column || typeof column.id !== 'string' || typeof column.header !== 'string' || !column.value) stop('export-option-invalid', 'A column has an id, a header and a value.', { category: 'format', path: `$.columns[${index}]` });
        if (seen.has(column.id)) stop('export-option-invalid', `Column id "${column.id}" is used twice.`, { category: 'format', path: `$.columns[${index}].id` });
        seen.add(column.id);
        if (column.width !== undefined) positive(column.width, `columns[${index}].width`);
        if (column.minWidth !== undefined) positive(column.minWidth, `columns[${index}].minWidth`);
        return { column, width: Math.max(column.width ?? defaultWidth(column), column.minWidth ?? 0) } satisfies ResolvedColumn;
    });
    for (const id of cells.keys()) if (!seen.has(id) && explicit) stop('export-binding-unknown', `Column "${id}" is bound to a representation but is not in the report.`, { category: 'format', path: '$.content.cells' });

    const scope = raw.scope ?? ({ kind: 'project', projectId: '' } as const);
    const background = raw.background === undefined ? (format === 'pdf' || format === 'jpeg' ? '#ffffff' : null) : raw.background;
    return {
        accepted: raw.acceptedLossIds ?? [],
        allowDiagnosticPlan: raw.allowDiagnosticPlan === true,
        assets,
        background: background === 'transparent' || background === 'none' ? null : background,
        baselines: raw.baselines ?? [],
        bindings: { cells, resource: resourceBinding, taskbar },
        bold,
        columns: resolvedColumns,
        direction,
        explicitColumns: explicit,
        fitWidthPages,
        fonts,
        format,
        jpegQuality,
        locale,
        margins,
        maxPages: limit(raw.maxPages, 'maxPages', 10_000),
        maxRasterPixels: limit(raw.maxRasterPixels, 'maxRasterPixels', 67_108_864),
        orientation,
        page,
        pixelRatio: raw.pixelRatio === undefined ? 1 : positive(raw.pixelRatio, 'pixelRatio'),
        primary,
        report,
        representations,
        resourceRepresentations,
        rowHeight: raw.rowHeight === undefined ? 36 : positive(raw.rowHeight, 'rowHeight'),
        scale,
        scope: scope as NonNullable<GanttExportOptions['scope']>,
        timeCellWidth: raw.timeCellWidth === undefined ? 40 : positive(raw.timeCellWidth, 'timeCellWidth'),
        timeDirection,
        zone: raw.zone
    };
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Rows                                                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export const taskKey = (ref: { projectId: string; taskId: string }): string => `${ref.projectId}\u0000${ref.taskId}`;

export interface Row {
    readonly assignmentId?: string;
    readonly cells: readonly string[];
    readonly depth: number;
    readonly key: string;
    readonly resource?: GanttResourceRecord;
    readonly schedule: GanttTaskSchedule | null;
    readonly task: GanttTaskRecord | null;
    readonly wbs: string;
}

export interface Selection {
    readonly diagnosticPlan: boolean;
    readonly range: { readonly end: number; readonly start: number } | null;
    readonly rows: readonly Row[];
    readonly scopeLabel: string;
    readonly projectNames: string;
    readonly taskSet: ReadonlySet<string>;
}

const COLLATOR = new Intl.Collator('en', { numeric: true });

function outline(model: GanttReadonly<GanttSnapshot>['model'], projectId: string): { depth: number; task: GanttReadonly<GanttTaskRecord>; wbs: string }[] {
    const children = new Map<string | null, GanttReadonly<GanttTaskRecord>[]>();
    for (const task of model.tasks) {
        if (task.projectId !== projectId) continue;
        const list = children.get(task.parentId) ?? [];
        list.push(task);
        children.set(task.parentId, list);
    }
    for (const list of children.values()) list.sort((a, b) => a.order - b.order || COLLATOR.compare(a.id, b.id));
    const result: { depth: number; task: GanttReadonly<GanttTaskRecord>; wbs: string }[] = [];
    const walk = (parent: string | null, depth: number, prefix: string): void => {
        (children.get(parent) ?? []).forEach((task, index) => {
            const wbs = prefix ? `${prefix}.${index + 1}` : String(index + 1);
            result.push({ depth, task, wbs });
            walk(task.id, depth + 1, wbs);
        });
    };
    walk(null, 0, '');
    return result;
}

export interface TextContext {
    readonly format: (ms: number) => string;
    readonly settings: { hoursPerDay: string; hoursPerWeek: string } | undefined;
    readonly locale: string;
}

export function makeFormatters(zone: string, locale: string): (ms: number) => string {
    const formatter = new Intl.DateTimeFormat(locale, { day: '2-digit', hour: '2-digit', hourCycle: 'h23', minute: '2-digit', month: 'short', timeZone: zone, year: 'numeric' });
    return (ms) => formatter.format(new Date(ms)).replace(/[  ]/g, ' ');
}

const fieldKey = (model: GanttReadonly<GanttSnapshot>['model'], id: string): string | null => {
    const field = model.customFields.find((entry) => entry.id === id);
    return field ? `${field.namespace}:${field.name}` : null;
};

/** The text of a task cell for a column. */
export function taskCell(snapshot: GanttReadonly<GanttSnapshot>, column: GanttColumn, row: { task: GanttReadonly<GanttTaskRecord>; schedule: GanttReadonly<GanttTaskSchedule> | null; wbs: string }, text: TextContext): string {
    const { task, schedule } = row;
    const value = column.value;
    if (value.kind === 'custom') {
        const key = fieldKey(snapshot.model, value.fieldId);
        const raw = key ? task.data?.[key] : undefined;
        return raw === undefined || raw === null ? '' : typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
    }
    const settings = text.settings as never;
    switch (value.field) {
        case 'name':
            return task.name;
        case 'start': {
            const instant = schedule?.start ?? task.start;
            return instant ? text.format(instantMs(instant)) : '';
        }
        case 'finish': {
            const instant = schedule?.finish ?? task.finish;
            return instant ? text.format(instantMs(instant)) : '';
        }
        case 'duration': {
            const quantity = schedule?.duration ?? task.duration;
            return quantity ? formatGanttQuantity(quantity as never, { locale: text.locale, settings }) : '';
        }
        case 'work': {
            const quantity = schedule?.work ?? task.work;
            return quantity ? formatGanttQuantity(quantity as never, { locale: text.locale, settings }) : '';
        }
        case 'physicalCompletion': {
            const fraction = task.completion?.physical;
            return fraction === undefined ? '' : `${Math.round(Number(fraction) * 100)}%`;
        }
        case 'resources': {
            const names = snapshot.model.assignments
                .filter((assignment) => assignment.projectId === task.projectId && assignment.task.taskId === task.id)
                .map((assignment) => snapshot.model.resources.find((resource) => resource.id === assignment.resource.resourceId)?.name ?? assignment.resource.resourceId);
            return names.join(', ');
        }
        case 'wbs':
            return row.wbs;
    }
}

function compare(a: string, b: string): number {
    const na = Number(a);
    const nb = Number(b);
    if (a.trim() !== '' && b.trim() !== '' && Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
    return COLLATOR.compare(a, b);
}

function matches(filter: GanttFilter, cellOf: (columnId: string) => string): boolean {
    switch (filter.kind) {
        case 'and':
            return filter.children.every((child) => matches(child, cellOf));
        case 'or':
            return filter.children.some((child) => matches(child, cellOf));
        case 'extension':
            return stop('export-filter-unsupported', 'An extension filter cannot be evaluated for output.', { category: 'format', path: '$.scope.projection.filter' }, 'unsupported');
        case 'condition': {
            const cell = cellOf(filter.columnId);
            const wanted = filter.value === undefined || filter.value === null ? '' : String(filter.value);
            switch (filter.operator) {
                case 'eq':
                    return cell === wanted;
                case 'neq':
                    return cell !== wanted;
                case 'contains':
                    return cell.toLowerCase().includes(wanted.toLowerCase());
                case 'is-empty':
                    return cell.trim() === '';
                case 'lt':
                    return compare(cell, wanted) < 0;
                case 'lte':
                    return compare(cell, wanted) <= 0;
                case 'gt':
                    return compare(cell, wanted) > 0;
                case 'gte':
                    return compare(cell, wanted) >= 0;
            }
        }
    }
    return true;
}

/** Checks the accepted schedule and returns the status label state. */
export function checkSchedule(snapshot: GanttReadonly<GanttSnapshot>, options: Resolved): { diagnosticPlan: boolean } {
    const schedule = snapshot.schedule;
    if (!schedule || snapshot.status === 'pending' || snapshot.status === 'disposed' || snapshot.status === 'inspection')
        stop('export-schedule-stale', 'There is no accepted schedule for this revision; wait for the calculation to settle before output.', { category: 'schedule' }, 'stale');
    if (snapshot.status === 'partial' || schedule.status === 'partial') stop('export-schedule-incomplete', 'The accepted schedule is partial; output needs a complete schedule.', { category: 'schedule' }, 'unsupported');
    if (schedule.status === 'unsupported') stop('export-schedule-unsupported', 'The accepted schedule uses features the calculation does not support; output is not available.', { category: 'schedule' }, 'unsupported');
    if (snapshot.status === 'conflicted' || schedule.status === 'conflicted') {
        if (!options.allowDiagnosticPlan) stop('export-schedule-conflicted', 'The accepted schedule is conflicted; set allowDiagnosticPlan to create a labeled diagnostic plan.', { category: 'schedule' }, 'conflict');
        return { diagnosticPlan: true };
    }
    return { diagnosticPlan: false };
}

/** Selects the rows of a report for the scope, with their cells. */
export function selectRows(snapshot: GanttReadonly<GanttSnapshot>, options: Resolved, source: GanttReadonly<GanttExportContext> | undefined, losses: LossLedger, text: TextContext): Selection {
    const model = snapshot.model;
    const schedule = snapshot.schedule as NonNullable<GanttSnapshot['schedule']>;
    const byTask = new Map<string, GanttReadonly<GanttTaskSchedule>>();
    for (const entry of schedule.tasks) byTask.set(taskKey(entry.task), entry);
    const scope = options.scope;
    const labels = ENGLISH_GANTT_TEXT;
    let projectIds: string[];
    let scopeLabel: string = labels.reportProjectScope;
    let range: { end: number; start: number } | null = null;
    let wanted: Set<string> | null = null;
    let projection: GanttReadonly<GanttProjection> | null = null;
    if (scope.kind === 'project' || scope.kind === 'range') {
        const projectId = scope.projectId || (model.projects.length === 1 ? (model.projects[0] as { id: string }).id : '');
        if (!projectId || !model.projects.some((project) => project.id === projectId))
            stop('export-scope-invalid', projectId ? `Project "${projectId}" does not exist.` : 'Name the project to export; a plan with several projects has no default.', { category: 'format', path: '$.scope.projectId' });
        projectIds = [projectId];
        if (scope.kind === 'range') {
            const start = instantMs(scope.range.start);
            const end = instantMs(scope.range.end);
            if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) stop('export-scope-invalid', 'The range is an increasing pair of instants.', { category: 'format', path: '$.scope.range' });
            range = { end, start };
            scopeLabel = labels.reportRangeScope;
        }
    } else if (scope.kind === 'filtered') {
        projectIds = model.projects.map((project) => project.id);
        projection = scope.projection;
        scopeLabel = labels.reportFilteredScope;
    } else if (scope.kind === 'selection') {
        projectIds = model.projects.map((project) => project.id);
        wanted = new Set(scope.tasks.map(taskKey));
        scopeLabel = labels.reportSelectionScope;
        for (const ref of scope.tasks)
            if (!model.tasks.some((task) => task.projectId === ref.projectId && task.id === ref.taskId)) stop('export-selection-unknown', `Task "${ref.taskId}" does not exist.`, { category: 'format', path: '$.scope.tasks' });
    } else {
        const viewport = scope.sessionSnapshot ?? source?.viewport ?? null;
        if (!viewport) stop('export-viewport-missing', 'Viewport scope needs a measured viewport from a captured root.', { category: 'format', path: '$.scope.sessionSnapshot' });
        projectIds = model.projects.map((project) => project.id);
        wanted = new Set(viewport.tasks.map(taskKey));
        range = { end: instantMs(viewport.range.end), start: instantMs(viewport.range.start) };
        scopeLabel = labels.reportViewportScope;
    }
    const projectNames = model.projects
        .filter((project) => projectIds.includes(project.id))
        .map((project) => project.name)
        .join(', ');
    const inScope = (entries: ReturnType<typeof outline>) => entries;
    let entries = projectIds.flatMap((id) => inScope(outline(model, id)));
    if (wanted) entries = entries.filter((entry) => (wanted as Set<string>).has(taskKey({ projectId: entry.task.projectId, taskId: entry.task.id })));
    if (scope.kind === 'range' && range) {
        const window = range;
        entries = entries.filter((entry) => {
            const sched = byTask.get(taskKey({ projectId: entry.task.projectId, taskId: entry.task.id }));
            if (!sched?.start || !sched.finish) return false;
            return instantMs(sched.finish) >= window.start && instantMs(sched.start) <= window.end;
        });
    }
    const taskRows: Row[] = [];
    let ordered = entries;
    if (projection) {
        const known = new Map<string, GanttColumn>();
        for (const column of [...DEFAULT_COLUMNS, ...(source?.configuredColumns ?? []), ...(source?.columns ?? []), ...options.columns.map((entry) => entry.column)]) known.set(column.id, column as GanttColumn);
        const columnOf = (id: string): GanttColumn => {
            const found = known.get(id);
            if (found) return found;
            const field = model.customFields.find((entry) => entry.id === id);
            if (field) return { header: field.name, id, value: { fieldId: id, kind: 'custom' } };
            return stop('export-filter-column-unknown', `The projection refers to the column "${id}", which is not declared.`, { category: 'format', path: '$.scope.projection' });
        };
        const rowOf = (entry: (typeof entries)[number]) => ({ schedule: byTask.get(taskKey({ projectId: entry.task.projectId, taskId: entry.task.id })) ?? null, task: entry.task, wbs: entry.wbs });
        const cellFor = (entry: (typeof entries)[number], id: string): string => taskCell(snapshot, columnOf(id), rowOf(entry), text);
        const search = projection.search.trim().toLowerCase();
        ordered = entries.filter((entry) => {
            if (projection.filter && !matches(projection.filter as never, (id) => cellFor(entry, id))) return false;
            if (search) {
                const haystack = [...known.values()]
                    .map((column) => taskCell(snapshot, column, rowOf(entry), text))
                    .join('\u0000')
                    .toLowerCase();
                if (!haystack.includes(search)) return false;
            }
            return true;
        });
        for (const sort of [...projection.sort].reverse()) {
            const direction = sort.direction === 'desc' ? -1 : 1;
            ordered = [...ordered].sort((a, b) => direction * compare(cellFor(a, sort.columnId), cellFor(b, sort.columnId)));
        }
        if (projection.groupBy.length) losses.add({ disposition: 'omitted', entities: [], id: 'omitted:export-grouping', message: 'Grouping is not drawn; rows are listed in order.', path: '$.scope.projection.groupBy' });
    }
    const shownKeys = new Set(ordered.map((entry) => taskKey({ projectId: entry.task.projectId, taskId: entry.task.id })));

    if (options.report === 'schedule') {
        for (const entry of ordered) {
            const sched = byTask.get(taskKey({ projectId: entry.task.projectId, taskId: entry.task.id })) ?? null;
            taskRows.push({
                cells: options.columns.map((column) => taskCell(snapshot, column.column, { schedule: sched, task: entry.task, wbs: entry.wbs }, text)),
                depth: entry.depth,
                key: taskKey({ projectId: entry.task.projectId, taskId: entry.task.id }),
                schedule: sched as never,
                task: entry.task as never,
                wbs: entry.wbs
            });
        }
    }

    // Dependencies whose other endpoint is outside the report are listed as omissions.
    if (scope.kind !== 'project') {
        for (const dependency of model.dependencies) {
            const from = shownKeys.has(taskKey(dependency.from));
            const to = shownKeys.has(taskKey(dependency.to));
            if (from !== to) {
                const missing = from ? dependency.to : dependency.from;
                losses.add({
                    disposition: 'omitted',
                    entities: [{ id: dependency.id, kind: 'dependency', projectId: dependency.projectId }],
                    id: `omitted:export-link-${dependency.id}`,
                    message: `Dependency ${dependency.id} links to task ${missing.taskId}, which is not in this report.`,
                    path: `$.dependencies[${dependency.id}]`
                });
            }
        }
    }

    let rows: Row[] = taskRows;
    const modelTasks = new Map(model.tasks.map((task) => [taskKey({ projectId: task.projectId, taskId: task.id }), task]));
    const resourceName = (ref: { resourceId: string }): string => model.resources.find((resource) => resource.id === ref.resourceId)?.name ?? ref.resourceId;
    if (options.report === 'resources') {
        const resources = model.resources.filter((resource) => resource.kind === 'work' && (resource.scope.kind === 'document' || projectIds.includes(resource.scope.projectId)));
        rows = resources.map((resource) => ({ cells: [], depth: 0, key: `resource\u0000${resource.id}`, resource: resource as never, schedule: null, task: null, wbs: '' }));
    } else if (options.report === 'assignments') {
        const list = model.assignments.filter((assignment) => projectIds.includes(assignment.projectId) && (!wanted || shownKeys.has(taskKey(assignment.task))) && (!projection || shownKeys.has(taskKey(assignment.task))));
        rows = list.map((assignment) => {
            const task = modelTasks.get(taskKey(assignment.task)) ?? null;
            const sched = byTask.get(taskKey(assignment.task)) ?? null;
            const cells = options.columns.map((column) => {
                switch (column.column.id) {
                    case 'assignment-task':
                        return task?.name ?? assignment.task.taskId;
                    case 'assignment-resource':
                        return resourceName(assignment.resource);
                    case 'assignment-units':
                        return assignment.units === undefined ? '' : `${Math.round(Number(assignment.units) * 100)}%`;
                    case 'assignment-work':
                        return assignment.work ? formatGanttQuantity(assignment.work as never, { locale: text.locale, settings: text.settings as never }) : '';
                    default:
                        return '';
                }
            });
            return { assignmentId: assignment.id, cells, depth: 0, key: `assignment\u0000${assignment.projectId}\u0000${assignment.id}`, schedule: sched as never, task: task as never, wbs: '' } satisfies Row;
        });
    }
    return { diagnosticPlan: false, projectNames, range, rows, scopeLabel, taskSet: shownKeys };
}
