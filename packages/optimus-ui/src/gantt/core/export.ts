/**
 * Detached visual output: `preflightGanttExport`, `exportGantt` and the shared report build behind `prepareGanttPrint`. One captured
 * accepted revision becomes a paginated scene (rows by time, grid and headers repeated on every page, dependency continuations and an
 * appendix), which SVG, the first-party PDF writer or browser raster then serialize. No download, no network, no platform font lookup.
 */
import type { GanttArtifact, GanttExportContext, GanttExportNode, GanttExportOptions, GanttExportPlan, GanttExportRepresentation, GanttReadonly, GanttResourceExportRepresentation, GanttResult, GanttSnapshot } from '@openng/optimus-ui/types/gantt';
import { artifact, createBounds, diagnostic, failure, fileStem, instantMs, loss, lossReview, LossLedger, run, success, stop, toInstant, versionContext, resolveLocal, civilOf, type Bounds, type Loss } from './io-util';
import { paragraphRtl, textWidth, type FontInfo } from './export-font';
import { looseColor, parseColor, parsePath, validateNode, type Box, type Layer, type PageLink, type PageScene, type SceneEnvironment } from './export-scene';
import { checkSchedule, makeFormatters, resolveOptions, selectRows, taskKey, type Format, type Resolved, type Row, type Selection, type TextContext } from './export-report';
import { renderSvg } from './export-svg';
import { renderPdf } from './export-pdf';
import { queryGanttLoad } from './queries';
import { ENGLISH_GANTT_TEXT } from './text';

export type { GanttExportNode };

const DAY_MS = 86_400_000;
const TITLE_HEIGHT = 34;
const FOOTER_HEIGHT = 42;
const LINE_HEIGHT = 14;
const FOOTER_DEPENDENCIES = 3;
const RASTER_AXIS_LIMIT = 32_767;

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Scene helpers                                                                                                                        */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

interface Placed {
    readonly max: number;
    readonly min: number;
    readonly node: GanttExportNode;
}

interface RowScene {
    readonly grid: GanttExportNode[];
    readonly time: Placed[];
}

interface DependencyScene {
    readonly from: number;
    readonly id: string;
    readonly node: Placed;
    readonly to: number;
}

function xRange(node: GanttExportNode, font: (id: string) => FontInfo | undefined): [number, number] {
    switch (node.kind) {
        case 'rect':
        case 'image':
            return [node.x, node.x + node.width];
        case 'text': {
            const f = font(node.fontId);
            return [node.x, node.x + (f ? textWidth(f, node.text, node.fontSize, paragraphRtl(node.text)) : node.text.length * node.fontSize)];
        }
        case 'path': {
            const parsed = parsePath(node.d);
            let min = Infinity;
            let max = -Infinity;
            if (parsed.ok)
                for (const segment of parsed.segments) {
                    const xs = segment.c === 'C' ? [segment.v[0], segment.v[2], segment.v[4]] : segment.c === 'M' || segment.c === 'L' || segment.c === 'H' ? [segment.v[0]] : [];
                    for (const x of xs) {
                        if (x < min) min = x;
                        if (x > max) max = x;
                    }
                }
            return min === Infinity ? [0, 0] : [min - node.strokeWidth, max + node.strokeWidth];
        }
    }
}

const rect = (x: number, y: number, width: number, height: number, fill: string): GanttExportNode => ({ fill, height, kind: 'rect', width, x, y });

const PALETTE = {
    ahead: '#94a3b8',
    bar: '#2f6fb3',
    barDone: '#1d4a80',
    critical: '#b3261e',
    criticalDone: '#7f1a14',
    header: '#e8edf3',
    line: '#d4dbe3',
    link: '#64748b',
    manual: '#9e491c',
    manualDone: '#6e3213',
    overload: '#b3261e',
    summary: '#334155',
    text: '#17303d',
    textMuted: '#52606d',
    load: '#2f6fb3'
} as const;

/** Truncates a text to a width with dots when the font has them; otherwise cuts it. */
function fit(font: FontInfo, text: string, size: number, width: number): string {
    const rtl = paragraphRtl(text);
    if (width <= 0) return '';
    if (textWidth(font, text, size, rtl) <= width) return text;
    const dots = font.glyph(0x2e) !== 0 ? '...' : '';
    const chars = [...text];
    let low = 0;
    let high = chars.length;
    while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (textWidth(font, chars.slice(0, mid).join('') + dots, size, rtl) <= width) low = mid;
        else high = mid - 1;
    }
    return low === 0 ? '' : chars.slice(0, low).join('').trimEnd() + dots;
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Build                                                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

export interface Report {
    readonly diagnostics: GanttExportPlan['diagnostics'];
    readonly env: SceneEnvironment;
    readonly losses: readonly Loss[];
    readonly meta: { readonly description: string; readonly language: string; readonly title: string };
    readonly nodeCount: number;
    readonly options: Resolved;
    readonly pages: readonly PageScene[];
    readonly plan: GanttExportPlan;
}

const midnight = (ms: number, zone: string, up: boolean): number => {
    const civil = civilOf(ms, zone);
    const text = `${String(civil.year).padStart(4, '0')}-${String(civil.month).padStart(2, '0')}-${String(civil.day).padStart(2, '0')}T00:00:00`;
    const resolved = resolveLocal(text, zone);
    const start = resolved.ok ? resolved.ms : ms - (civil.hour * 3600 + civil.minute * 60 + civil.second) * 1000;
    return up && start < ms ? start + DAY_MS : start;
};

/** Builds the whole scene of one captured revision. Every failure is a diagnostic; nothing is partial. */
export async function buildReport(snapshot: GanttReadonly<GanttSnapshot>, rawOptions: GanttExportOptions | Omit<GanttExportOptions, 'format'>, format: Format, source: GanttReadonly<GanttExportContext> | undefined, bounds: Bounds): Promise<Report> {
    const options = resolveOptions(rawOptions, format, source);
    if (source && source.snapshot.model.editRevision !== snapshot.model.editRevision) stop('export-capture-stale', 'The captured context belongs to another revision than the snapshot.', { category: 'schedule' }, 'stale');
    bounds.check();
    bounds.progress('capture', 0);
    const status = checkSchedule(snapshot, options);
    const model = snapshot.model;
    const text = ENGLISH_GANTT_TEXT;
    const losses = new LossLedger();
    const fmt = makeFormatters(options.zone, options.locale);
    const firstProject = model.projects[0];
    const textContext: TextContext = { format: fmt, locale: options.locale, settings: firstProject ? { hoursPerDay: firstProject.settings.hoursPerDay, hoursPerWeek: firstProject.settings.hoursPerWeek } : undefined };
    const selection = selectRows(snapshot, options, source, losses, textContext);
    const rows = selection.rows;
    const schedule = snapshot.schedule as NonNullable<GanttSnapshot['schedule']>;
    const env: SceneEnvironment = { assets: options.assets, fonts: options.fonts, format };
    const fontOf = (id: string): FontInfo | undefined => options.fonts.get(id);

    // Baselines.
    for (const id of options.baselines) if (!model.baselines.some((baseline) => baseline.id === id)) stop('export-baseline-unknown', `Baseline "${id}" does not exist.`, { category: 'format', path: '$.baselines' });
    const baselineSpans = options.baselines.map((id) => {
        const baseline = model.baselines.find((entry) => entry.id === id)!;
        const spans = new Map<string, { finish: number; start: number }>();
        for (const entry of baseline.tasks) if (entry.start && entry.finish) spans.set(taskKey(entry.task), { finish: instantMs(entry.finish), start: instantMs(entry.start) });
        return spans;
    });

    // Time range.
    const spans: { finish: number; start: number }[] = [];
    const considerTasks = options.report === 'schedule' || options.report === 'assignments';
    const rangeRows: readonly Row[] = considerTasks ? rows : [];
    for (const row of rangeRows) {
        const start = row.schedule?.start ?? row.task?.start;
        const finish = row.schedule?.finish ?? row.task?.finish;
        if (start && finish) spans.push({ finish: instantMs(finish), start: instantMs(start) });
    }
    if (options.report === 'resources') {
        for (const entry of schedule.tasks) if (entry.start && entry.finish) spans.push({ finish: instantMs(entry.finish), start: instantMs(entry.start) });
    }
    for (const map of baselineSpans)
        for (const row of rows)
            if (row.task) {
                const span = map.get(row.key);
                if (span) spans.push(span);
            }
    let startMs: number;
    let endMs: number;
    if (selection.range) {
        startMs = selection.range.start;
        endMs = selection.range.end;
    } else if (spans.length) {
        startMs = Math.min(...spans.map((span) => span.start));
        endMs = Math.max(...spans.map((span) => span.finish));
    } else {
        const anchor = firstProject ? instantMs(firstProject.anchor) : Date.now();
        startMs = anchor;
        endMs = anchor + 7 * DAY_MS;
    }
    startMs = midnight(startMs, options.zone, false);
    endMs = Math.max(midnight(endMs, options.zone, true), startMs + DAY_MS);
    const dayCount = Math.ceil((endMs - startMs) / DAY_MS - 1e-9);
    endMs = startMs + dayCount * DAY_MS;
    if (dayCount > 20_000) stop('export-range-too-long', `The time axis spans ${dayCount} days; reduce the scope or use a range scope.`, { category: 'format' });

    // Geometry. `fitWidthPages` derives the scale from the horizontal page budget.
    const printW = options.page.width - options.margins.left - options.margins.right;
    const printH = options.page.height - options.margins.top - options.margins.bottom;
    const gridW0 = options.columns.reduce((total, column) => total + column.width, 0);
    const timeW0 = dayCount * options.timeCellWidth;
    let scale = options.scale;
    if (options.fitWidthPages !== null) scale = Math.min(1, (options.fitWidthPages * printW) / (options.fitWidthPages * gridW0 + timeW0));
    const rowH = options.rowHeight * scale;
    const cellW = options.timeCellWidth * scale;
    const gridW = gridW0 * scale;
    const timeW = dayCount * cellW;
    const headerH = Math.max(rowH, 24 * scale);
    const timeAvail = printW - gridW;
    if (timeAvail < 24) stop('export-grid-too-wide', `The grid is ${Math.round(gridW)} px wide on a ${Math.round(printW)} px page; reduce the columns or the scale, or use fitWidthPages.`, { category: 'format', path: '$.columns' });
    const bodyH = printH - TITLE_HEIGHT - FOOTER_HEIGHT;
    const rowsPerPage = Math.floor((bodyH - headerH) / rowH);
    if (rowsPerPage < 1) stop('export-page-too-small', 'The page is too small for one row with its header; reduce rowHeight or scale.', { category: 'format' });
    const timePages = Math.max(1, Math.ceil(timeW / timeAvail - 1e-9));
    const rowPages = Math.max(1, Math.ceil(rows.length / rowsPerPage));
    const chartPages = rowPages * timePages;
    if (chartPages > options.maxPages)
        stop('export-max-pages', `The report needs ${chartPages} pages (${rowPages} down by ${timePages} across); maxPages is ${options.maxPages}. Reduce the scope, scale or fit the width.`, { category: 'format', path: '$.maxPages' }, 'invalid');
    const pxPerMs = cellW / DAY_MS;
    const reverse = options.timeDirection === 'reverse';
    const xOf = (ms: number): number => (reverse ? timeW - (ms - startMs) * pxPerMs : (ms - startMs) * pxPerMs);
    const msOf = (x: number): number => startMs + (reverse ? timeW - x : x) / pxPerMs;
    bounds.progress('layout', 0, rows.length);

    // Fonts for the built-in text.
    const size = Math.max(5, Math.min(14, rowH * 0.34));
    const headerSize = Math.max(5, Math.min(13, headerH * 0.34));
    const base = options.primary;
    const bold = options.bold;

    // Resource load (resources report).
    const loads = new Map<string, ReturnType<typeof queryGanttLoad> extends GanttResult<infer L> ? L : never>();
    if (options.report === 'resources' && rows.length) {
        const result = queryGanttLoad(snapshot as unknown as GanttSnapshot, { bucket: 'day', range: { end: toInstant(endMs), start: toInstant(startMs) }, zone: options.zone });
        if (!result.ok) stop('export-load-unavailable', 'The resource load could not be calculated.', { category: 'schedule' }, 'failed');
        for (const row of rows) {
            if (!row.resource) continue;
            const buckets = result.value.buckets.filter((bucket) => bucket.resource.resourceId === row.resource!.id);
            loads.set(row.key, { ...result.value, buckets } as never);
        }
    }

    // Representations.
    const fallback = (id: string, why: string): void => {
        losses.add(loss('converted', `export-fallback-${id}`, `Representation "${id}" returned no content (${why}); the built-in content is used.`, `$.representations[${id}]`));
    };
    const checkNodes = (nodes: readonly unknown[], boxLimit: Box | null, where: string): GanttExportNode[] => {
        nodes.forEach((node, index) => {
            const problem = validateNode(node, env, `${where}[${index}]`);
            if (problem) throw Object.assign(new Error(problem.message), { diagnostic: problem });
            if (format === 'pdf' && boxLimit && (node as GanttExportNode).kind === 'text') {
                const t = node as Extract<GanttExportNode, { kind: 'text' }>;
                const f = fontOf(t.fontId) as FontInfo;
                if (t.x + textWidth(f, t.text, t.fontSize, paragraphRtl(t.text)) > boxLimit.x + boxLimit.width + 0.01)
                    throw Object.assign(new Error('overflow'), {
                        diagnostic: diagnostic('export-text-overflow', `Text "${t.text.slice(0, 40)}" overflows its ${Math.round(boxLimit.width)} px box.`, { category: 'format', path: `${where}[${index}]` })
                    });
            }
        });
        return nodes as GanttExportNode[];
    };
    const callProvider = (id: string, render: () => GanttResult<readonly GanttExportNode[]>, boxLimit: Box | null, where: string): GanttExportNode[] | null => {
        let result: GanttResult<readonly GanttExportNode[]>;
        try {
            result = render();
        } catch (error) {
            fallback(id, error instanceof Error ? error.message : 'it threw');
            return null;
        }
        if (!result || result.ok !== true || !Array.isArray(result.value)) {
            fallback(id, result && result.ok === false ? (result.diagnostics[0]?.message ?? 'it failed') : 'it returned an invalid result');
            return null;
        }
        try {
            return checkNodes(result.value, boxLimit, where);
        } catch (error) {
            const problem = (error as { diagnostic?: ReturnType<typeof diagnostic> }).diagnostic;
            if (problem) stop(problem.code, problem.message, { category: 'format', path: problem.path });
            throw error;
        }
    };

    // Rows.
    const colX: number[] = [];
    {
        let x = 0;
        for (const column of options.columns) {
            colX.push(x);
            x += column.width * scale;
        }
    }
    const rowScenes: RowScene[] = [];
    const headerGrid: GanttExportNode[] = [];
    const headerTime: Placed[] = [];
    const timeGrid: Placed[] = [];
    const place = (node: GanttExportNode): Placed => {
        const [min, max] = xRange(node, fontOf);
        return { max, min, node };
    };

    // Grid header.
    options.columns.forEach((column, index) => {
        const x = colX[index] as number;
        const width = column.width * scale;
        headerGrid.push(rect(x, 0, width, headerH, PALETTE.header));
        headerGrid.push(rect(x + width - 1, 0, 1, headerH, PALETTE.line));
        const label = fit(bold, column.column.header, headerSize, width - 10 * scale);
        if (label) headerGrid.push({ color: PALETTE.text, fontId: bold.id, fontSize: headerSize, kind: 'text', text: label, x: x + 6 * scale, y: headerH / 2 + headerSize * 0.35 });
    });
    headerGrid.push(rect(0, headerH - 1, gridW, 1, PALETTE.line));

    // Time header: a month band and a day band; weekly and monthly gridlines.
    const monthFormat = new Intl.DateTimeFormat(options.locale, { month: 'short', timeZone: options.zone, year: 'numeric' });
    const dayFormat = new Intl.DateTimeFormat(options.locale, { day: 'numeric', timeZone: options.zone });
    const weekdayFormat = new Intl.DateTimeFormat('en-US', { timeZone: options.zone, weekday: 'short' });
    const bandH = headerH / 2;
    const bandSize = Math.max(4, Math.min(11, bandH * 0.62));
    const step = Math.max(1, Math.ceil((bandSize * 2.2) / cellW));
    {
        let monthStart = 0;
        let monthLabel = '';
        const flush = (endDay: number): void => {
            if (!monthLabel) return;
            const x1 = Math.min(xOf(startMs + monthStart * DAY_MS), xOf(startMs + endDay * DAY_MS));
            const width = Math.abs(xOf(startMs + endDay * DAY_MS) - xOf(startMs + monthStart * DAY_MS));
            const cell = fit(bold, monthLabel, bandSize, width - 6);
            headerTime.push(place(rect(x1, 0, width, bandH, PALETTE.header)));
            headerTime.push(place(rect(x1 + width - 1, 0, 1, bandH, PALETTE.line)));
            if (cell) headerTime.push(place({ color: PALETTE.text, fontId: bold.id, fontSize: bandSize, kind: 'text', text: cell, x: x1 + 4, y: bandH / 2 + bandSize * 0.35 }));
        };
        for (let day = 0; day < dayCount; day++) {
            const noon = startMs + day * DAY_MS + DAY_MS / 2;
            const label = monthFormat.format(new Date(noon));
            if (label !== monthLabel) {
                flush(day);
                monthLabel = label;
                monthStart = day;
            }
            const x = xOf(startMs + day * DAY_MS);
            const width = cellW;
            const left = reverse ? x - width : x;
            const weekday = weekdayFormat.format(new Date(noon));
            if (day % step === 0) {
                const cellLeft = reverse ? x - width * step : x;
                const dayLabel = fit(base, dayFormat.format(new Date(noon)), bandSize, width * step - 3);
                headerTime.push(place(rect(cellLeft, bandH, width * step, bandH, PALETTE.header)));
                if (dayLabel) headerTime.push(place({ color: PALETTE.textMuted, fontId: base.id, fontSize: bandSize, kind: 'text', text: dayLabel, x: cellLeft + 3, y: bandH + bandH / 2 + bandSize * 0.35 }));
            }
            if (cellW >= 14) timeGrid.push(place(rect(left, 0, 1, 1, '#eef1f5')));
            else if (weekday === 'Mon' || day === 0) timeGrid.push(place(rect(left, 0, 1, 1, PALETTE.line)));
        }
        flush(dayCount);
        headerTime.push(place(rect(0, headerH - 1, timeW, 1, PALETTE.line)));
    }

    const dependencies: DependencyScene[] = [];
    const rowIndex = new Map<string, number>();
    rows.forEach((row, index) => rowIndex.set(row.key, index));
    const barBoxOf = new Map<string, Box>();
    const chartTop = headerH;

    for (let index = 0; index < rows.length; index++) {
        if (index % 64 === 0) {
            bounds.check();
            bounds.progress('layout', index, rows.length);
        }
        const row = rows[index] as Row;
        const top = chartTop + index * rowH;
        const grid: GanttExportNode[] = [];
        const time: Placed[] = [];
        grid.push(rect(0, top + rowH - 1, gridW, 1, PALETTE.line));
        time.push(place(rect(gridW, top + rowH - 1, timeW, 1, PALETTE.line)));
        const cellBox = (columnIndex: number): Box => ({ height: rowH, width: (options.columns[columnIndex] as { width: number }).width * scale, x: colX[columnIndex] as number, y: top });

        // Resource rows: cells depend on the load.
        let cellTexts = row.cells;
        if (options.report === 'resources' && row.resource) {
            const load = loads.get(row.key);
            const capacity = Number(row.resource.capacity?.defaultUnits ?? '1');
            const peak = load ? Math.max(0, ...load.buckets.map((bucket) => Number(bucket.peakUnits))) : 0;
            cellTexts = options.columns.map((column) => {
                switch (column.column.id) {
                    case 'resource-name':
                        return row.resource!.name;
                    case 'resource-kind':
                        return row.resource!.kind;
                    case 'resource-capacity':
                        return `${Math.round(capacity * 100)}%`;
                    case 'resource-peak':
                        return `${Math.round(peak * 100)}%`;
                    default:
                        return '';
                }
            });
        }

        options.columns.forEach((column, columnIndex) => {
            const box = cellBox(columnIndex);
            const representationId = options.bindings.cells.get(column.column.id);
            let nodes: GanttExportNode[] | null = null;
            if (options.report === 'schedule' && representationId && row.task) {
                const representation = options.representations.get(representationId) as GanttExportRepresentation;
                nodes = callProvider(representationId, () => representation.render({ box, column: column.column, schedule: row.schedule, task: row.task! } as never), box, `$.representations[${representationId}]`);
            } else if (options.report === 'resources' && columnIndex === 0 && options.bindings.resource && row.resource) {
                const representation = options.resourceRepresentations.get(options.bindings.resource) as GanttResourceExportRepresentation;
                const load = loads.get(row.key);
                nodes = callProvider(options.bindings.resource, () => representation.render({ box, load: load as never, resource: row.resource! } as never), box, `$.resourceRepresentations[${options.bindings.resource}]`);
            }
            if (nodes) {
                grid.push(...nodes);
                return;
            }
            const indent = columnIndex === 0 && options.report === 'schedule' ? row.depth * 12 * scale : 0;
            const label = fit(base, cellTexts[columnIndex] ?? '', size, box.width - indent - 10 * scale);
            if (label) grid.push({ color: PALETTE.text, fontId: base.id, fontSize: size, kind: 'text', text: label, x: box.x + 6 * scale + indent, y: top + rowH / 2 + size * 0.35 });
        });
        if (gridW > 0) grid.push(rect(gridW - 1, top, 1, rowH, PALETTE.line));

        // Timeline content.
        const startMsOf = row.schedule?.start ? instantMs(row.schedule.start) : row.task?.start ? instantMs(row.task.start) : null;
        const finishMsOf = row.schedule?.finish ? instantMs(row.schedule.finish) : row.task?.finish ? instantMs(row.task.finish) : null;
        const absX = (x: number): number => gridW + x;
        if (options.report === 'resources' && row.resource) {
            const load = loads.get(row.key);
            const capacity = Math.max(Number(row.resource.capacity?.defaultUnits ?? '1'), 0.0001);
            for (const bucket of load?.buckets ?? []) {
                const s = instantMs(bucket.range.start);
                const e = instantMs(bucket.range.end);
                const ratio = Math.min(1.5, Number(bucket.peakUnits) / capacity);
                if (ratio <= 0) continue;
                const x1 = Math.min(xOf(s), xOf(e));
                const width = Math.max(1, Math.abs(xOf(e) - xOf(s)) - 1);
                const height = Math.max(1, rowH * 0.7 * (ratio / 1.5));
                time.push(place(rect(absX(x1), top + rowH * 0.85 - height, width, height, bucket.overloads.length ? PALETTE.overload : PALETTE.load)));
            }
        } else if (startMsOf !== null && finishMsOf !== null && row.task) {
            const x1 = Math.min(xOf(startMsOf), xOf(finishMsOf));
            const width = Math.abs(xOf(finishMsOf) - xOf(startMsOf));
            const critical = row.schedule?.critical === 'driving';
            const manual = row.task.mode === 'manual';
            const fill = row.task.kind === 'summary' ? PALETTE.summary : critical ? PALETTE.critical : manual ? PALETTE.manual : PALETTE.bar;
            const done = row.task.kind === 'summary' ? PALETTE.summary : critical ? PALETTE.criticalDone : manual ? PALETTE.manualDone : PALETTE.barDone;
            const barH = row.task.kind === 'summary' ? rowH * 0.22 : row.task.kind === 'milestone' ? rowH * 0.5 : rowH * 0.46;
            const barTop = top + (rowH - barH) / 2 - (options.baselines.length ? rowH * 0.06 : 0);
            const box: Box = { height: barH, width: row.task.kind === 'milestone' ? barH : Math.max(width, 1), x: absX(row.task.kind === 'milestone' ? x1 - barH / 2 : x1), y: barTop };
            barBoxOf.set(row.key, { height: barH, width: Math.max(width, 0), x: absX(x1), y: barTop });
            let nodes: GanttExportNode[] | null = null;
            if (options.bindings.taskbar) {
                const representation = options.representations.get(options.bindings.taskbar) as GanttExportRepresentation;
                nodes = callProvider(options.bindings.taskbar, () => representation.render({ box, schedule: row.schedule, task: row.task! } as never), null, `$.representations[${options.bindings.taskbar}]`);
            }
            if (nodes) for (const node of nodes) time.push(place(node));
            else if (row.task.kind === 'milestone') time.push(place(rect(box.x, box.y, box.width, box.height, fill)));
            else {
                time.push(place(rect(box.x, box.y, box.width, box.height, fill)));
                const progress = Number(row.task.completion?.physical ?? '0');
                if (progress > 0 && row.task.kind !== 'summary') {
                    const doneW = Math.min(1, progress) * box.width;
                    time.push(place(rect(reverse ? box.x + box.width - doneW : box.x, box.y + box.height * 0.62, doneW, box.height * 0.38, done)));
                }
                if (row.task.kind === 'summary') {
                    time.push(place(rect(box.x, box.y, Math.min(3, box.width), barH * 2.2, fill)));
                    time.push(place(rect(box.x + Math.max(0, box.width - 3), box.y, Math.min(3, box.width), barH * 2.2, fill)));
                }
            }
            baselineSpans.forEach((map) => {
                const span = map.get(row.key);
                if (!span) return;
                const bx1 = Math.min(xOf(span.start), xOf(span.finish));
                time.push(place(rect(absX(bx1), top + rowH * 0.76, Math.max(1, Math.abs(xOf(span.finish) - xOf(span.start))), rowH * 0.1, PALETTE.ahead)));
            });
        }
        rowScenes.push({ grid, time });
    }

    // Dependency paths between drawn bars.
    for (const dependency of model.dependencies) {
        const fromKey = taskKey(dependency.from);
        const toKey = taskKey(dependency.to);
        const from = rowIndex.get(fromKey);
        const to = rowIndex.get(toKey);
        if (from === undefined || to === undefined || options.report !== 'schedule') continue;
        const a = barBoxOf.get(fromKey);
        const b = barBoxOf.get(toKey);
        if (!a || !b) continue;
        const type = dependency.type;
        const fromStart = type === 'SS' || type === 'SF';
        const toFinish = type === 'FF' || type === 'SF';
        const left = (box: Box, atStart: boolean): number => (reverse ? (atStart ? box.x + box.width : box.x) : atStart ? box.x : box.x + box.width);
        const x1 = left(a, fromStart);
        const x2 = left(b, !toFinish);
        const y1 = chartTop + from * rowH + rowH / 2;
        const y2 = chartTop + to * rowH + rowH / 2;
        const out = reverse ? -6 : 6;
        const lead = x1 + out;
        const arrow = reverse ? -4 : 4;
        const d = `M ${x1} ${y1} L ${lead} ${y1} L ${lead} ${y2} L ${x2} ${y2} M ${x2 - arrow} ${y2 - 3} L ${x2} ${y2} L ${x2 - arrow} ${y2 + 3}`;
        dependencies.push({ from: Math.min(from, to), id: dependency.id, node: place({ d, kind: 'path', stroke: PALETTE.link, strokeWidth: 1 }), to: Math.max(from, to) });
    }

    // Pagination across rows and time.
    interface ChartPage {
        index: number;
        rowEnd: number;
        rowStart: number;
        timeStart: number;
        windowWidth: number;
    }
    const chart: ChartPage[] = [];
    for (let r = 0; r < rowPages; r++)
        for (let t = 0; t < timePages; t++) {
            const timeStart = t * timeAvail;
            chart.push({ index: r * timePages + t + 1, rowEnd: Math.min(rows.length, (r + 1) * rowsPerPage), rowStart: Math.min(rows.length, r * rowsPerPage), timeStart, windowWidth: Math.min(timeAvail, timeW - timeStart) });
        }
    // Pages that hold each task: the row range and a time overlap of its bar.
    const pagesOf = (rowIdx: number): number[] => {
        const box = barBoxOf.get(rows[rowIdx]!.key);
        const found: number[] = [];
        for (const page of chart) {
            if (rowIdx < page.rowStart || rowIdx >= page.rowEnd) continue;
            if (!box) {
                if (page.timeStart === 0) found.push(page.index);
                continue;
            }
            const lo = box.x - gridW;
            const hi = lo + Math.max(box.width, 1);
            if (hi >= page.timeStart && lo <= page.timeStart + page.windowWidth) found.push(page.index);
        }
        return found;
    };
    interface Continuation {
        id: string;
        linked: number[];
        source: number[];
    }
    const continuations: Continuation[] = [];
    const taskIndexOf = new Map<string, number>();
    rows.forEach((row, index) => taskIndexOf.set(row.key, index));
    for (const dependency of model.dependencies) {
        const fromIndex = taskIndexOf.get(taskKey(dependency.from));
        const toIndex = taskIndexOf.get(taskKey(dependency.to));
        if (fromIndex === undefined || toIndex === undefined || options.report !== 'schedule') continue;
        const source = pagesOf(fromIndex);
        const linked = pagesOf(toIndex);
        const union = new Set([...source, ...linked]);
        if (union.size > 1) continuations.push({ id: dependency.id, linked, source });
    }
    const continuationsOn = (pageIndex: number): Continuation[] => continuations.filter((entry) => entry.source.includes(pageIndex) || entry.linked.includes(pageIndex));
    const needsAppendix = chart.some((page) => continuationsOn(page.index).length > FOOTER_DEPENDENCIES);
    const appendixLines = continuations.length;
    const linesPerAppendixPage = Math.max(1, Math.floor((printH - TITLE_HEIGHT - FOOTER_HEIGHT) / LINE_HEIGHT));
    const appendixPages = needsAppendix ? Math.max(1, Math.ceil(appendixLines / linesPerAppendixPage)) : 0;
    const totalPages = chart.length + appendixPages;
    if (totalPages > options.maxPages) stop('export-max-pages', `The report needs ${totalPages} pages including ${appendixPages} dependency appendix pages; maxPages is ${options.maxPages}.`, { category: 'format', path: '$.maxPages' });

    // Raster limits are checked before any page is composed.
    const stripW = options.page.width * options.pixelRatio;
    const stripH = options.page.height * totalPages * options.pixelRatio;
    if (format === 'png' || format === 'jpeg') {
        if (stripW > RASTER_AXIS_LIMIT || stripH > RASTER_AXIS_LIMIT || Math.ceil(stripW) * Math.ceil(stripH) > options.maxRasterPixels)
            stop(
                'export-raster-too-large',
                `The ${format.toUpperCase()} strip needs ${Math.ceil(stripW)} x ${Math.ceil(stripH)} px (${(Math.ceil(stripW) * Math.ceil(stripH)).toLocaleString('en-US')} pixels) for ${totalPages} pages; at most ${RASTER_AXIS_LIMIT} px per axis and ${options.maxRasterPixels.toLocaleString('en-US')} pixels are allowed. Reduce pixelRatio or the scope, or choose SVG or PDF.`,
                { category: 'format', path: '$.pixelRatio' }
            );
    }

    // Page labels.
    const diagnosticCount = schedule.diagnostics.length;
    const reportLabel = options.report === 'schedule' ? text.reportSchedule : options.report === 'resources' ? text.reportResources : text.reportAssignments;
    const legendLabel = options.report === 'schedule' ? text.reportScheduleLegend : options.report === 'resources' ? text.reportResourceLegend : text.reportAssignments;
    const projectName = selection.projectNames || model.name;
    const title = text.formatReportTitle(projectName, reportLabel, status.diagnosticPlan ? text.diagnosticPlan : undefined);
    const direction = options.direction === 'rtl' ? text.reportRtl : text.reportLtr;
    const timeDirection = reverse ? text.reportReverse : text.reportForward;
    const scaleLabel = `${Math.round(scale * 100)}%`;
    const L = options.margins.left;
    const T = options.margins.top;
    const pages: PageScene[] = [];
    let nodeCount = 0;
    const plannedPages: GanttExportPlan['pages'][number][] = [];
    const clipText = (value: string, width: number, font: FontInfo, fontSize: number): string => fit(font, value, fontSize, width);
    // Every text of the built-in content must be drawable with the supplied fonts; one check per distinct font and text.
    const checkedTexts = new Set<string>();
    const checkTexts = (nodes: readonly GanttExportNode[], where: string): void => {
        for (const node of nodes) {
            if (node.kind !== 'text') continue;
            const key = `${node.fontId}\u0000${node.text}`;
            if (checkedTexts.has(key)) continue;
            checkedTexts.add(key);
            const problem = validateNode(node, env, where);
            if (problem) stop(problem.code, problem.message, { category: 'format', path: problem.path });
        }
    };
    if (options.background !== null && (format === 'pdf' ? parseColor(options.background) === null : looseColor(options.background) === null))
        stop('export-color-unsupported', 'The background is an opaque #RGB, #RRGGBB or basic named color.', { category: 'format', path: '$.background' });

    for (let p = 0; p < chart.length; p++) {
        const page = chart[p] as ChartPage;
        if (p % 8 === 0) {
            bounds.check();
            bounds.progress('pages', p, totalPages);
        }
        const pageTop = T + TITLE_HEIGHT;
        const bodyBottom = pageTop + headerH + (page.rowEnd - page.rowStart) * rowH;
        const gridX = options.direction === 'rtl' ? L + printW - gridW : L;
        const timeX = options.direction === 'rtl' ? L : L + gridW;
        const dyRows = pageTop - page.rowStart * rowH;
        const layers: Layer[] = [];
        // Grid layer.
        if (gridW > 0) {
            const nodes: GanttExportNode[] = [];
            for (const node of headerGrid) nodes.push(translate(node, gridX, pageTop));
            for (let r = page.rowStart; r < page.rowEnd; r++) for (const node of (rowScenes[r] as RowScene).grid) nodes.push(translate(node, gridX, dyRows));
            layers.push({ clip: { height: bodyBottom - pageTop, width: gridW, x: gridX, y: pageTop }, nodes });
        }
        // Time layer.
        {
            const lo = page.timeStart;
            const hi = page.timeStart + page.windowWidth;
            const dx = timeX - (gridW + lo);
            const nodes: GanttExportNode[] = [];
            const visible = (item: Placed): boolean => item.max >= gridW + lo - 1 && item.min <= gridW + hi + 1;
            for (const item of headerTime) {
                const shifted = { ...item, max: item.max + gridW, min: item.min + gridW };
                if (visible(shifted)) nodes.push(translate(item.node, timeX - lo, pageTop));
            }
            for (const item of timeGrid) {
                const shifted = { ...item, max: item.max + gridW, min: item.min + gridW };
                if (!visible(shifted) || item.node.kind !== 'rect') continue;
                nodes.push({ ...item.node, height: bodyBottom - pageTop - headerH, width: item.node.width, x: item.node.x + timeX - lo, y: pageTop + headerH });
            }
            for (let r = page.rowStart; r < page.rowEnd; r++) for (const item of (rowScenes[r] as RowScene).time) if (visible(item)) nodes.push(translate(item.node, dx, dyRows));
            for (const dependency of dependencies) {
                if (dependency.to < page.rowStart || dependency.from >= page.rowEnd || !visible(dependency.node)) continue;
                nodes.push(translate(dependency.node.node, dx, dyRows));
            }
            layers.push({ clip: { height: bodyBottom - pageTop, width: page.windowWidth, x: timeX, y: pageTop }, nodes });
        }
        // Page text: title, legend, range, footer, dependency continuations.
        const rangeStart = Math.min(msOf(page.timeStart), msOf(page.timeStart + page.windowWidth));
        const rangeEnd = Math.max(msOf(page.timeStart), msOf(page.timeStart + page.windowWidth));
        const pageContinuations = continuationsOn(page.index);
        const links: PageLink[] = [];
        const lines: { text: string; y: number; size: number; color: string; bold?: boolean }[] = [
            { bold: true, color: PALETTE.text, size: 11, text: title, y: T + 13 },
            { color: PALETTE.textMuted, size: 8, text: text.formatReportLegend(legendLabel, diagnosticCount), y: T + 27 }
        ];
        const footerTop = T + printH - FOOTER_HEIGHT + 12;
        const shown = pageContinuations.slice(0, FOOTER_DEPENDENCIES).map((entry) => entry.id);
        let continuationLine = text.formatReportLinkContinuations(legendLabel, shown.length ? shown.join(', ') : '-');
        if (pageContinuations.length > FOOTER_DEPENDENCIES && appendixPages) {
            const appendixFirst = chart.length + 1;
            continuationLine = text.formatReportAppendixLink(continuationLine, appendixFirst);
            links.push({ box: { height: LINE_HEIGHT, width: printW, x: L, y: footerTop - 10 }, page: appendixFirst });
        }
        lines.push({ color: PALETTE.textMuted, size: 8, text: continuationLine, y: footerTop });
        lines.push({ color: PALETTE.textMuted, size: 8, text: text.formatReportRange(page.rowStart + (page.rowEnd > page.rowStart ? 1 : 0), page.rowEnd, fmt(rangeStart), fmt(rangeEnd)), y: footerTop + 13 });
        lines.push({ color: PALETTE.textMuted, size: 8, text: text.formatReportFooter(page.index, totalPages, model.id, model.editRevision, selection.scopeLabel, scaleLabel, options.zone, direction, timeDirection), y: footerTop + 26 });
        const decor = lines.map(
            (line) => ({ color: line.color, fontId: (line.bold ? bold : base).id, fontSize: line.size, kind: 'text' as const, text: clipText(line.text, printW, line.bold ? bold : base, line.size), x: L, y: line.y }) satisfies GanttExportNode
        );
        layers.push({ clip: null, nodes: decor });
        for (const layer of layers) checkTexts(layer.nodes, `$.page[${page.index}]`);
        for (const layer of layers) nodeCount += layer.nodes.length;
        pages.push({ background: options.background, height: options.page.height, index: page.index, kind: 'chart', layers, links, title: `${title} (${page.index}/${totalPages})`, width: options.page.width });
        plannedPages.push({
            continuations: pageContinuations.map((entry) => ({ dependencyId: entry.id, pages: [...new Set([...entry.source, ...entry.linked])].filter((index) => index !== page.index).sort((a, b) => a - b) })),
            index: page.index,
            rowRange: { end: page.rowEnd, start: page.rowStart },
            timeRange: { end: toInstant(rangeEnd), start: toInstant(rangeStart) }
        });
    }

    // Dependency appendix.
    for (let a = 0; a < appendixPages; a++) {
        const index = chart.length + a + 1;
        const entries = continuations.slice(a * linesPerAppendixPage, (a + 1) * linesPerAppendixPage);
        const lines: GanttExportNode[] = [];
        const links: PageLink[] = [];
        const ranges = (list: readonly number[]): string => {
            const sorted = [...list].sort((x, y) => x - y);
            const out: string[] = [];
            for (let i = 0; i < sorted.length;) {
                let j = i;
                while (j + 1 < sorted.length && (sorted[j + 1] as number) === (sorted[j] as number) + 1) j++;
                out.push(j > i ? `${sorted[i]}-${sorted[j]}` : String(sorted[i]));
                i = j + 1;
            }
            return out.join(', ');
        };
        const idWidth = Math.min(printW * 0.3, 240);
        entries.forEach((entry, i) => {
            const y = T + TITLE_HEIGHT + 12 + i * LINE_HEIGHT;
            const reference = text.formatContinuationReference(ranges(entry.source), ranges(entry.linked));
            lines.push({ color: PALETTE.text, fontId: base.id, fontSize: 8, kind: 'text', text: clipText(entry.id, idWidth - 6, base, 8), x: L, y });
            lines.push({ color: PALETTE.textMuted, fontId: base.id, fontSize: 8, kind: 'text', text: clipText(reference, printW - idWidth, base, 8), x: L + idWidth, y });
            if (entry.source[0] !== undefined) links.push({ box: { height: LINE_HEIGHT, width: idWidth, x: L, y: y - 10 }, page: entry.source[0] });
        });
        const heading: GanttExportNode[] = [
            { color: PALETTE.text, fontId: bold.id, fontSize: 11, kind: 'text', text: clipText(`${text.formatContinuationTitle(index)} | ${text.continuationPageColumns}`, printW, bold, 11), x: L, y: T + 13 },
            { color: PALETTE.textMuted, fontId: base.id, fontSize: 7, kind: 'text', text: clipText(text.formatContinuationInstructions(text.none), printW, base, 7), x: L, y: T + 26 },
            {
                color: PALETTE.textMuted,
                fontId: base.id,
                fontSize: 8,
                kind: 'text',
                text: clipText(text.formatReportFooter(index, totalPages, model.id, model.editRevision, selection.scopeLabel, scaleLabel, options.zone, direction, timeDirection), printW, base, 8),
                x: L,
                y: T + printH - FOOTER_HEIGHT + 25
            }
        ];
        const nodes = [...heading, ...lines];
        checkTexts(nodes, `$.appendix[${a}]`);
        nodeCount += nodes.length;
        pages.push({ background: options.background, height: options.page.height, index, kind: 'appendix', layers: [{ clip: null, nodes }], links, title: `${text.formatContinuationTitle(index)} (${index}/${totalPages})`, width: options.page.width });
        plannedPages.push({
            continuations: entries.map((entry) => ({ dependencyId: entry.id, pages: [...entry.linked].sort((x, y) => x - y) })),
            index,
            rowRange: { end: 0, start: 0 },
            timeRange: { end: toInstant(endMs), start: toInstant(startMs) }
        });
    }

    // Validate every provider node already done at creation; check the built-in text nodes against the fonts.
    bounds.progress('pages', totalPages, totalPages);
    const lossList = losses.all;
    const assetBytes = [...options.assets.values()].reduce((total, asset) => total + asset.bytes.length, 0);
    const fontBytes = [...options.fonts.values()].reduce((total, font) => total + font.bytes.length, 0);
    const estimatedBytes =
        format === 'svg'
            ? Math.round(nodeCount * 110 + fontBytes * 1.34 + assetBytes * 1.34)
            : format === 'pdf'
              ? Math.round(nodeCount * 70 + fontBytes * 0.6 + assetBytes)
              : Math.round(Math.ceil(stripW) * Math.ceil(stripH) * (format === 'png' ? 0.35 : 0.12));
    const plan: GanttExportPlan = {
        context: versionContext(snapshot),
        diagnostics: status.diagnosticPlan ? [diagnostic('export-diagnostic-plan', `${text.diagnosticPlan}: the schedule is conflicted and the output is labeled accordingly.`, { category: 'schedule', severity: 'warning' })] : [],
        estimatedBytes,
        losses: lossList.filter((entry) => entry.disposition !== 'exact'),
        pages: plannedPages
    };
    return { diagnostics: plan.diagnostics, env, losses: lossList, meta: { description: `${reportLabel} | ${selection.scopeLabel} | revision ${model.editRevision}`, language: options.locale, title }, nodeCount, options, pages, plan };
}

function translate(node: GanttExportNode, dx: number, dy: number): GanttExportNode {
    switch (node.kind) {
        case 'rect':
        case 'image':
        case 'text':
            return { ...node, x: node.x + dx, y: node.y + dy };
        case 'path': {
            const parsed = parsePath(node.d);
            if (!parsed.ok) return node;
            const d = parsed.segments
                .map((segment) => {
                    switch (segment.c) {
                        case 'M':
                        case 'L':
                            return `${segment.c} ${segment.v[0] + dx} ${segment.v[1] + dy}`;
                        case 'H':
                            return `H ${segment.v[0] + dx}`;
                        case 'V':
                            return `V ${segment.v[0] + dy}`;
                        case 'C':
                            return `C ${segment.v[0] + dx} ${segment.v[1] + dy} ${segment.v[2] + dx} ${segment.v[3] + dy} ${segment.v[4] + dx} ${segment.v[5] + dy}`;
                        case 'Z':
                            return 'Z';
                    }
                })
                .join(' ');
            return { ...node, d };
        }
    }
}

/* ------------------------------------------------------------------------------------------------------------------------------------ */
/* Public API                                                                                                                           */
/* ------------------------------------------------------------------------------------------------------------------------------------ */

const MEDIA: Readonly<Record<Format, { extension: string; mediaType: string }>> = {
    jpeg: { extension: 'jpg', mediaType: 'image/jpeg' },
    pdf: { extension: 'pdf', mediaType: 'application/pdf' },
    png: { extension: 'png', mediaType: 'image/png' },
    svg: { extension: 'svg', mediaType: 'image/svg+xml' }
};

/**
 * Captures one accepted revision and reviews the complete scene (fonts and script coverage, content bindings, assets, the two-axis page
 * estimate) without mounting content or touching the network. Losses are listed, not enforced; `exportGantt` enforces them.
 */
export async function preflightGanttExport(snapshot: GanttReadonly<GanttSnapshot>, options: GanttExportOptions, source?: GanttReadonly<GanttExportContext>): Promise<GanttResult<GanttExportPlan>> {
    return run(async () => {
        const bounds = createBounds({ onProgress: options?.onProgress, signal: options?.signal });
        const report = await buildReport(snapshot, options, options?.format, source, bounds);
        return success(report.plan, report.diagnostics);
    });
}

/**
 * Produces SVG, browser raster or first-party searchable PDF bytes from the same scene and page contract as preflight. Unaccepted
 * losses fail with `loss-review-required` diagnostics. Nothing is downloaded; the application owns the bytes.
 */
export async function exportGantt(snapshot: GanttReadonly<GanttSnapshot>, options: GanttExportOptions, source?: GanttReadonly<GanttExportContext>): Promise<GanttResult<GanttArtifact>> {
    return run(async () => {
        const bounds = createBounds({ onProgress: options?.onProgress, signal: options?.signal });
        const report = await buildReport(snapshot, options, options?.format, source, bounds);
        const pending = lossReview(report.losses, report.options.accepted);
        if (pending.length) return failure('invalid', pending);
        bounds.check();
        bounds.progress('serialize', 0, 1);
        const format = report.options.format;
        let bytes: Uint8Array;
        if (format === 'svg') bytes = new TextEncoder().encode(renderSvg(report.pages, report.env, report.meta));
        else if (format === 'pdf') bytes = await renderPdf(report.pages, report.env, report.meta);
        else bytes = await rasterize(renderSvg(report.pages, report.env, report.meta), report, bounds);
        bounds.check();
        bounds.progress('serialize', 1, 1);
        const model = snapshot.model;
        const stem = fileStem(`${model.name}-${report.options.report}`, 'gantt');
        return success(artifact(snapshot, { bytes, diagnostics: report.diagnostics, filename: `${stem}.${MEDIA[format].extension}`, losses: report.losses, mediaType: MEDIA[format].mediaType }), report.diagnostics);
    });
}

interface RasterGlobals {
    Blob?: typeof Blob;
    Image?: new () => { decode?: () => Promise<void>; height: number; onerror: (() => void) | null; onload: (() => void) | null; src: string; width: number };
    URL?: { createObjectURL: (blob: Blob) => string; revokeObjectURL: (url: string) => void };
    document?: { createElement: (name: 'canvas') => { getContext: (kind: '2d') => any; height: number; toBlob: (callback: (blob: Blob | null) => void, type: string, quality?: number) => void; width: number } };
}

/** Rasterizes the SVG strip through the browser canvas. Needs Canvas and image decoding; server output uses SVG or PDF. */
async function rasterize(svg: string, report: Report, bounds: Bounds): Promise<Uint8Array> {
    const g = globalThis as unknown as RasterGlobals;
    if (!g.document || !g.Image || !g.Blob || !g.URL) stop('export-raster-unavailable', 'PNG and JPEG need a browser with Canvas and image decoding; use SVG or PDF on the server.', { category: 'format' }, 'unsupported');
    const options = report.options;
    const width = Math.ceil(options.page.width * options.pixelRatio);
    const height = Math.ceil(options.page.height * report.pages.length * options.pixelRatio);
    const blob = new g.Blob!([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = g.URL!.createObjectURL(blob);
    try {
        const image = new g.Image!();
        await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = () => reject(new Error('The SVG could not be decoded for rasterization.'));
            image.src = url;
        });
        bounds.check();
        const canvas = g.document!.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) stop('export-raster-unavailable', 'The 2D canvas context is unavailable.', { category: 'format' }, 'unsupported');
        if (options.format === 'jpeg') {
            context.fillStyle = options.background ?? '#ffffff';
            context.fillRect(0, 0, width, height);
        }
        context.drawImage(image, 0, 0, width, height);
        const mime = options.format === 'jpeg' ? 'image/jpeg' : 'image/png';
        const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, options.jpegQuality));
        if (!out) stop('export-raster-failed', 'The canvas produced no image; the output may exceed the browser limits.', { category: 'format' }, 'failed');
        return new Uint8Array(await out.arrayBuffer());
    } catch (error) {
        if (error instanceof Error && error.name === 'OperationError') throw error;
        if (error && typeof error === 'object' && 'diagnostics' in error) throw error;
        return stop('export-raster-failed', error instanceof Error ? error.message : 'Rasterization failed.', { category: 'format' }, 'failed');
    } finally {
        g.URL!.revokeObjectURL(url);
    }
}
