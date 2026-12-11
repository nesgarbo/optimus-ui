import { inflateSync } from 'node:zlib';
import type { GanttExportOptions, GanttExportRepresentation, GanttReadonly, GanttSnapshot } from '@openng/optimus-ui/types/gantt';
import { describe, expect, it } from 'vitest';
import { exportGantt, preflightGanttExport } from './export';
import { fixtureFont, snapshotWith } from './export-fixture';
import { classify, parseTrueType, shapeVisual, subsetFont } from './export-font';
import { fixtureInput, fixtureModel } from './io-fixture';
import { createGanttModel } from './model';
import type { GanttModelInput } from '@openng/optimus-ui/types/gantt';

const base = (extra: Partial<GanttExportOptions> = {}): GanttExportOptions => ({ fonts: [fixtureFont()], format: 'svg', zone: 'UTC', ...extra });

const snapshot = (): GanttReadonly<GanttSnapshot> => snapshotWith(fixtureModel());
const text = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

/** A model with one task and no links, for text-coverage cases. */
const singleTaskModel = (task: Record<string, unknown>) => fixtureModel({ assignments: [], dependencies: [], tasks: [task] as never });

/** A chain of tasks and dependencies so that pages and continuations exist. */
function chainModel(count: number, skipLinks = false) {
    const input = fixtureInput() as unknown as Record<string, unknown[]>;
    const tasks = Array.from({ length: count }, (_, i) => ({ id: `t${i}`, name: `Step ${i}`, duration: { value: 4, unit: 'hour' } }));
    const link = (id: string, from: number, to: number) => ({
        id,
        projectId: 'delivery',
        from: { projectId: 'delivery', taskId: `t${from}` },
        to: { projectId: 'delivery', taskId: `t${to}` },
        type: 'FS',
        lag: { kind: 'duration', value: { value: 0, unit: 'hour' }, sign: 1, calendar: { kind: 'successor' } }
    });
    const dependencies = [...Array.from({ length: count - 1 }, (_, i) => link(`d${i}`, i, i + 1)), ...(skipLinks ? Array.from({ length: count - 2 }, (_, i) => link(`s${i}`, i, i + 2)) : [])];
    const created = createGanttModel({ ...input, tasks, dependencies, assignments: [] } as unknown as GanttModelInput);
    if (!created.ok) throw new Error(created.diagnostics.map((d) => d.message).join('\n'));
    return created.value;
}

describe('fonts and script profile', () => {
    it('parses a static TrueType font and rejects CFF, variable and restricted fonts', () => {
        const ok = parseTrueType(fixtureFont());
        expect(ok.ok).toBe(true);
        if (ok.ok) {
            expect(ok.font.unitsPerEm).toBe(1000);
            expect(ok.font.glyph(0x41)).toBeGreaterThan(0);
            expect(ok.font.glyph(0x1f600)).toBe(0);
        }
        expect(parseTrueType(fixtureFont({ cff: true }))).toMatchObject({ code: 'font-format-unsupported', ok: false });
        expect(parseTrueType(fixtureFont({ variable: true }))).toMatchObject({ code: 'font-format-unsupported', ok: false });
        expect(parseTrueType(fixtureFont({ embedding: 'restricted' }))).toMatchObject({ code: 'font-embedding-restricted', ok: false });
        expect(parseTrueType(fixtureFont({ fsType: 2 }))).toMatchObject({ code: 'font-embedding-restricted', ok: false });
    });

    it('classifies scripts, joins Arabic letters and reverses right-to-left runs', () => {
        expect(classify(0x41)).toBe('latin');
        expect(classify(0x05d0)).toBe('hebrew');
        expect(classify(0x0628)).toBe('arabic');
        expect(classify(0x4e00)).toBe('cjk');
        expect(classify(0x064e)).toMatchObject({ unsupported: 'mark' });
        expect(classify(0x0e01)).toMatchObject({ unsupported: 'script' });
        expect(classify(0x1f600)).toMatchObject({ unsupported: 'plane' });
        // beh + alef: initial beh joins to the final alef.
        const joined = shapeVisual('با', true);
        expect(joined.map((glyph) => glyph.codePoint)).toEqual([0xfe8e, 0xfe91]);
        // Latin inside a right-to-left paragraph keeps its order.
        const mixed = shapeVisual('א AB', true)
            .map((glyph) => glyph.logical)
            .join('');
        expect(mixed).toBe('AB א');
        // lam-alef ligature.
        expect(shapeVisual('لا', true)).toHaveLength(1);
    });
});

describe('font subsetting', () => {
    it('keeps glyph ids and the drawing tables only', () => {
        const parsed = parseTrueType(fixtureFont());
        expect(parsed.ok).toBe(true);
        if (!parsed.ok) return;
        const subset = subsetFont(parsed.font, [5, 9]);
        const view = new DataView(subset.buffer, subset.byteOffset, subset.byteLength);
        const tags = Array.from({ length: view.getUint16(4) }, (_, i) => String.fromCharCode(...subset.subarray(12 + i * 16, 16 + i * 16)));
        expect(tags).toEqual(['glyf', 'head', 'hhea', 'hmtx', 'loca', 'maxp']);
        // Long loca format, one entry per glyph plus one.
        const loca = tags.indexOf('loca');
        expect(view.getUint32(12 + loca * 16 + 12)).toBe((parsed.font.numGlyphs + 1) * 4);
    });
});

describe('preflightGanttExport', () => {
    it('plans one page for a small project, with zero-based end-exclusive rows', async () => {
        const result = await preflightGanttExport(snapshot(), base());
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value.pages).toHaveLength(1);
        expect(result.value.pages[0]).toMatchObject({ index: 1, rowRange: { end: 4, start: 0 } });
        expect(result.value.pages[0]!.timeRange.start).toBe('2026-11-16T00:00:00Z');
        expect(result.value.estimatedBytes).toBeGreaterThan(0);
        expect(result.value.context).toMatchObject({ documentId: 'fixture-plan', editVersion: 1 });
    });

    it('paginates across rows and time and repeats ranges', async () => {
        const result = await preflightGanttExport(snapshotWith(chainModel(12)), base({ rowHeight: 200, timeCellWidth: 400, zone: 'UTC' }));
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const pages = result.value.pages;
        expect(pages.length).toBeGreaterThan(2);
        expect(pages.map((page) => page.index)).toEqual(pages.map((_, i) => i + 1));
        // Across then down: the first row range repeats while time advances.
        const first = pages[0]!;
        const second = pages[1]!;
        expect(second.rowRange).toEqual(first.rowRange);
        expect(Date.parse(second.timeRange.start)).toBeGreaterThanOrEqual(Date.parse(first.timeRange.end) - 1);
        const rows = new Set(pages.map((page) => `${page.rowRange.start}-${page.rowRange.end}`));
        expect(rows.size).toBeGreaterThan(1);
    });

    it('computes a scale for fitWidthPages and rejects scale together with it', async () => {
        const fit = await preflightGanttExport(snapshotWith(chainModel(12)), base({ fitWidthPages: 1 }));
        expect(fit.ok).toBe(true);
        if (fit.ok) expect(new Set(fit.value.pages.map((page) => page.timeRange.start)).size).toBe(1);
        const both = await preflightGanttExport(snapshot(), base({ fitWidthPages: 1, scale: 1 }));
        expect(both).toMatchObject({ ok: false, reason: 'invalid' });
    });

    it('fails with the required count when maxPages is exceeded and reports raster limits with dimensions', async () => {
        const many = await preflightGanttExport(snapshotWith(chainModel(12)), base({ maxPages: 2, rowHeight: 200, timeCellWidth: 400 }));
        expect(many.ok).toBe(false);
        if (!many.ok) expect(many.diagnostics[0]!.code).toBe('export-max-pages');
        const raster = await preflightGanttExport(snapshot(), base({ format: 'png', pixelRatio: 100 }));
        expect(raster.ok).toBe(false);
        if (!raster.ok) {
            expect(raster.diagnostics[0]!.code).toBe('export-raster-too-large');
            expect(raster.diagnostics[0]!.message).toContain('SVG or PDF');
        }
        const pixels = await preflightGanttExport(snapshot(), base({ format: 'jpeg', maxRasterPixels: 1000 }));
        expect(pixels.ok).toBe(false);
    });

    it('lists the dependency exclusions of a selection and requires acceptance', async () => {
        const options = base({ scope: { kind: 'selection', tasks: [{ projectId: 'delivery', taskId: 'build' }] } });
        const plan = await preflightGanttExport(snapshot(), options);
        expect(plan.ok).toBe(true);
        if (!plan.ok) return;
        expect(plan.value.losses.map((entry) => entry.id)).toEqual(['omitted:export-link-build-inspect']);
        expect(plan.value.pages[0]!.rowRange).toEqual({ end: 1, start: 0 });
        const refused = await exportGantt(snapshot(), options);
        expect(refused.ok).toBe(false);
        if (!refused.ok) expect(refused.diagnostics[0]).toMatchObject({ code: 'loss-review-required', recoveries: [{ id: 'omitted:export-link-build-inspect' }] });
        const accepted = await exportGantt(snapshot(), { ...options, acceptedLossIds: ['omitted:export-link-build-inspect'] });
        expect(accepted.ok).toBe(true);
        if (accepted.ok) expect(accepted.value.losses).toHaveLength(1);
    });

    it('applies range, viewport and filtered scopes', async () => {
        const range = await preflightGanttExport(snapshot(), base({ scope: { kind: 'range', projectId: 'delivery', range: { start: '2026-11-17T00:00:00Z', end: '2026-11-17T23:00:00Z' } } }));
        expect(range.ok).toBe(true);
        if (range.ok) {
            expect(range.value.pages[0]!.timeRange.start).toBe('2026-11-17T00:00:00Z');
            expect(range.value.pages[0]!.rowRange.end).toBeGreaterThan(0);
        }
        const noViewport = await preflightGanttExport(snapshot(), base({ scope: { kind: 'viewport', sessionSnapshot: null } }));
        expect(noViewport).toMatchObject({ ok: false });
        const filtered = await preflightGanttExport(
            snapshot(),
            base({ scope: { kind: 'filtered', projection: { columns: [], filter: { columnId: 'name', kind: 'condition', operator: 'contains', value: 'child' }, groupBy: [], search: '', sort: [] } } })
        );
        expect(filtered.ok).toBe(true);
        if (filtered.ok) expect(filtered.value.pages[0]!.rowRange).toEqual({ end: 1, start: 0 });
        const unknown = await preflightGanttExport(snapshot(), base({ scope: { kind: 'filtered', projection: { columns: [], filter: { columnId: 'nope', kind: 'condition', operator: 'eq', value: 'x' }, groupBy: [], search: '', sort: [] } } }));
        expect(unknown.ok).toBe(false);
        if (!unknown.ok) expect(unknown.diagnostics[0]!.code).toBe('export-filter-column-unknown');
    });

    it('rejects partial, stale and unsupported schedules; conflicted needs allowDiagnosticPlan', async () => {
        const model = fixtureModel();
        expect(await preflightGanttExport(snapshotWith(model, 'partial', 'partial'), base())).toMatchObject({ ok: false, reason: 'unsupported' });
        expect(await preflightGanttExport(snapshotWith(model, 'complete', 'pending'), base())).toMatchObject({ ok: false, reason: 'stale' });
        expect(await preflightGanttExport(snapshotWith(model, 'unsupported'), base())).toMatchObject({ ok: false, reason: 'unsupported' });
        expect(await preflightGanttExport(snapshotWith(model, 'conflicted'), base())).toMatchObject({ ok: false, reason: 'conflict' });
        const allowed = await exportGantt(snapshotWith(model, 'conflicted'), base({ allowDiagnosticPlan: true }));
        expect(allowed.ok).toBe(true);
        if (allowed.ok) expect(text(allowed.value.bytes)).toContain('DIAGNOSTIC PLAN');
    });

    it('requires a zone and an explicit permitted font and reports glyph and script gaps', async () => {
        expect(await preflightGanttExport(snapshot(), { ...base(), zone: undefined as never })).toMatchObject({ ok: false });
        const noFont = await preflightGanttExport(snapshot(), base({ fonts: [] }));
        expect(noFont.ok).toBe(false);
        if (!noFont.ok) expect(noFont.diagnostics[0]!.code).toBe('font-missing');
        const emoji = fixtureModel({ assignments: [], dependencies: [], tasks: [{ id: 'a', name: 'Smile \u{1F600}', duration: { value: 1, unit: 'hour' } }] as never });
        const glyph = await preflightGanttExport(snapshotWith(emoji), base());
        expect(glyph.ok).toBe(false);
        if (!glyph.ok) expect(glyph.diagnostics[0]!.code).toBe('export-glyph-missing');
        const mark = singleTaskModel({ id: 'a', name: 'é', duration: { value: 1, unit: 'hour' } });
        const pdf = await preflightGanttExport(snapshotWith(mark), base({ format: 'pdf' }));
        expect(pdf.ok).toBe(false);
        if (!pdf.ok) expect(pdf.diagnostics[0]!.code).toMatch(/export-(script-unsupported|glyph-missing)/);
    });

    it('rejects cancelled operations without partial output', async () => {
        const controller = new AbortController();
        controller.abort();
        const result = await exportGantt(snapshot(), base({ signal: controller.signal }));
        expect(result).toMatchObject({ ok: false, reason: 'cancelled' });
    });
});

describe('dependency continuations and appendix', () => {
    it('records continuations on chart pages and adds a linked appendix when the footer overflows', async () => {
        const snap = snapshotWith(chainModel(14, true));
        const options = base({ rowHeight: 120, timeCellWidth: 400 });
        const result = await preflightGanttExport(snap, options);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const pages = result.value.pages;
        const isChart = (page: (typeof pages)[number]): boolean => page.rowRange.end > page.rowRange.start;
        const chart = pages.filter(isChart);
        for (const page of chart) for (const entry of page.continuations) expect(entry.pages).not.toContain(page.index);
        expect(chart.some((page) => page.continuations.length > 3)).toBe(true);
        const appendix = pages.filter((page) => !isChart(page));
        expect(appendix.length).toBeGreaterThan(0);
        expect(appendix[0]!.index).toBe(chart.length + 1);
        expect(appendix.flatMap((page) => page.continuations.map((entry) => entry.dependencyId))).toContain('s0');
        // The appendix counts toward maxPages.
        const capped = await preflightGanttExport(snap, { ...options, maxPages: pages.length - 1 });
        expect(capped.ok).toBe(false);
        // Chart footers and dependency ids link to each other in the SVG.
        const svg = await exportGantt(snap, options);
        expect(svg.ok).toBe(true);
        if (svg.ok) {
            const markup = text(svg.value.bytes);
            expect(markup).toContain('Dependency continuations | Page');
            expect(markup).toContain(`href="#page-${chart.length + 1}"`);
            expect(markup).toContain('data-kind="appendix"');
        }
    });

    it('keeps short continuation lists in the footer without an appendix', async () => {
        const result = await preflightGanttExport(snapshotWith(chainModel(4)), base({ rowHeight: 100, timeCellWidth: 330 }));
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.value.pages.every((page) => page.rowRange.end > page.rowRange.start)).toBe(true);
    });
});

describe('exportGantt SVG', () => {
    it('writes a portable SVG with embedded fonts, every task and page metadata', async () => {
        const result = await exportGantt(snapshot(), base());
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const svg = text(result.value.bytes);
        expect(result.value.mediaType).toBe('image/svg+xml');
        expect(result.value.filename).toBe('Field-delivery-schedule.svg');
        expect(svg.startsWith('<?xml')).toBe(true);
        expect(svg).toContain('@font-face');
        expect(svg).toContain('data:font/ttf;base64,');
        for (const name of ['Build on site', 'Manual inspection', 'Child task']) expect(svg).toContain(name);
        expect(svg).toContain('Page 1/1');
        expect(svg).toContain(' revision ');
        expect(svg).toContain('Name');
        // No script, no foreignObject, no external reference.
        expect(svg).not.toMatch(/<script|foreignObject|xlink:href="http|href="http/);
        // The summary name with formula characters is escaped as text, not markup.
        expect(svg).toContain('=Phase, &quot;one&quot;');
        expect(result.value.context.editRevision).toBe(snapshot().model.editRevision);
    });

    it('defaults to A4 landscape and letter portrait when asked', async () => {
        const a4 = await exportGantt(snapshot(), base());
        const letter = await exportGantt(snapshot(), base({ paper: 'letter', orientation: 'portrait', fitWidthPages: 1 }));
        expect(a4.ok && letter.ok).toBe(true);
        if (!a4.ok || !letter.ok) return;
        expect(text(a4.value.bytes)).toMatch(/width="1122\.5\d*" height="793\.7\d*"/);
        expect(text(letter.value.bytes)).toMatch(/width="816(?:\.\d+)?" height="1056(?:\.\d+)?"/);
    });

    it('mirrors the time axis for reverse time and moves the grid for rtl', async () => {
        // The first two bars (critical build, then the next day's task) swap their left-to-right order when time is reversed.
        const bars = (svg: string): number[] => [...svg.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="[\d.]+" height="[\d.]+" fill="(?:#2f6fb3|#b3261e|#9e491c|#334155)"\/>/g)].map((match) => Number(match[1]));
        const forward = await exportGantt(snapshot(), base());
        const reverse = await exportGantt(snapshot(), base({ timeDirection: 'reverse' }));
        expect(forward.ok && reverse.ok).toBe(true);
        if (!forward.ok || !reverse.ok) return;
        const f = bars(text(forward.value.bytes));
        const r = bars(text(reverse.value.bytes));
        expect(f.length).toBe(r.length);
        expect(f.some((x, i) => i > 0 && x > f[0]!)).toBe(true);
        expect(r.some((x, i) => i > 0 && x < r[0]!)).toBe(true);
        const rtl = await exportGantt(snapshot(), base({ direction: 'rtl' }));
        expect(rtl.ok).toBe(true);
        if (rtl.ok) {
            const x = (svg: string): number => Number(/<text x="([\d.]+)"[^>]*>Build on site</.exec(svg)![1]);
            expect(x(text(rtl.value.bytes))).toBeGreaterThan(x(text(forward.value.bytes)) + 300);
        }
    });

    it('draws baselines and honors custom columns', async () => {
        const model = fixtureModel();
        const withBaseline = createGanttModel({
            ...(fixtureInput() as unknown as Record<string, unknown>),
            baselines: [
                {
                    id: 'b1',
                    name: 'Baseline',
                    capturedAt: '2026-11-01T00:00:00Z',
                    context: { documentId: 'fixture-plan', editRevision: 0, editVersion: 1, settingsRevision: 0 },
                    tasks: [{ task: { projectId: 'delivery', taskId: 'build' }, start: '2026-11-16T08:00:00Z', finish: '2026-11-16T17:00:00Z', segments: [] }],
                    assignments: [],
                    calendars: [],
                    costs: [],
                    projectSettings: []
                }
            ]
        } as unknown as GanttModelInput);
        void model;
        if (withBaseline.ok) {
            const out = await exportGantt(snapshotWith(withBaseline.value), base({ baselines: ['b1'] }));
            expect(out.ok).toBe(true);
            if (out.ok) expect(text(out.value.bytes)).toContain('#94a3b8');
        }
        const missing = await preflightGanttExport(snapshot(), base({ baselines: ['nope'] }));
        expect(missing.ok).toBe(false);
        const columns = await exportGantt(
            snapshot(),
            base({
                columns: [
                    { header: 'WBS', id: 'wbs', value: { field: 'wbs', kind: 'builtin' } },
                    { header: 'Done', id: 'done', value: { field: 'physicalCompletion', kind: 'builtin' } }
                ]
            })
        );
        expect(columns.ok).toBe(true);
        if (columns.ok) {
            const svg = text(columns.value.bytes);
            expect(svg).toContain('>WBS<');
            expect(svg).toContain('25%');
        }
        const hidden = await exportGantt(snapshot(), base({ columns: [] }));
        expect(hidden.ok).toBe(true);
        if (hidden.ok) expect(text(hidden.value.bytes)).not.toContain('>Name<');
    });

    it('builds resource and assignment reports', async () => {
        const resources = await exportGantt(snapshot(), base({ report: 'resources' }));
        expect(resources.ok).toBe(true);
        if (resources.ok) {
            const svg = text(resources.value.bytes);
            expect(svg).toContain('Site team');
            expect(svg).toContain('Peak load');
            expect(resources.value.filename).toContain('resources');
        }
        const assignments = await exportGantt(snapshot(), base({ report: 'assignments' }));
        expect(assignments.ok).toBe(true);
        if (assignments.ok) expect(text(assignments.value.bytes)).toContain('Build on site');
    });
});

describe('portable representations', () => {
    const rep = (render: GanttExportRepresentation['render']): GanttExportRepresentation => ({ id: 'bar', render });

    it('draws provider nodes instead of the built-in bar and validates them', async () => {
        const ok = await exportGantt(
            snapshot(),
            base({ content: { taskbar: 'bar' }, representations: [rep(({ box }) => ({ diagnostics: [], ok: true, value: [{ fill: '#123456', height: box.height, kind: 'rect', width: box.width, x: box.x, y: box.y }] }))] })
        );
        expect(ok.ok).toBe(true);
        if (ok.ok) {
            expect(text(ok.value.bytes)).toContain('#123456');
            expect(text(ok.value.bytes)).not.toContain('#2f6fb3');
        }
        const badColor = await exportGantt(
            snapshot(),
            base({ format: 'pdf', content: { taskbar: 'bar' }, representations: [rep(({ box }) => ({ diagnostics: [], ok: true, value: [{ fill: 'rgba(0,0,0,0.5)', height: 1, kind: 'rect', width: 1, x: box.x, y: box.y }] }))] })
        );
        expect(badColor.ok).toBe(false);
        if (!badColor.ok) expect(badColor.diagnostics[0]!.code).toBe('export-color-unsupported');
        const badPath = await exportGantt(snapshot(), base({ content: { taskbar: 'bar' }, representations: [rep(() => ({ diagnostics: [], ok: true, value: [{ d: 'M 0 0 Q 1 1 2 2', kind: 'path', stroke: '#000', strokeWidth: 1 }] }))] }));
        expect(badPath.ok).toBe(false);
        if (!badPath.ok) expect(badPath.diagnostics[0]!.code).toBe('export-path-unsupported');
    });

    it('falls back with a reviewed loss when a provider fails, and rejects unknown or duplicate bindings', async () => {
        const options = base({ content: { taskbar: 'bar' }, representations: [rep(() => ({ diagnostics: [], ok: false, reason: 'failed' }) as never)] });
        const plan = await preflightGanttExport(snapshot(), options);
        expect(plan.ok).toBe(true);
        if (plan.ok) expect(plan.value.losses.map((entry) => entry.id)).toEqual(['converted:export-fallback-bar']);
        const refused = await exportGantt(snapshot(), options);
        expect(refused.ok).toBe(false);
        const accepted = await exportGantt(snapshot(), { ...options, acceptedLossIds: ['converted:export-fallback-bar'] });
        expect(accepted.ok).toBe(true);
        const unknown = await preflightGanttExport(snapshot(), base({ content: { taskbar: 'missing' } }));
        expect(unknown.ok).toBe(false);
        const duplicate = await preflightGanttExport(snapshot(), base({ content: { taskbar: 'bar' }, representations: [rep(() => ({ diagnostics: [], ok: true, value: [] })), rep(() => ({ diagnostics: [], ok: true, value: [] }))] }));
        expect(duplicate.ok).toBe(false);
        const duplicateCell = await preflightGanttExport(
            snapshot(),
            base({
                content: {
                    cells: [
                        { columnId: 'name', representationId: 'bar' },
                        { columnId: 'name', representationId: 'bar' }
                    ]
                },
                representations: [rep(() => ({ diagnostics: [], ok: true, value: [] }))]
            })
        );
        expect(duplicateCell.ok).toBe(false);
    });

    it('calls the resource provider with the load of each resource', async () => {
        const seen: number[] = [];
        const result = await exportGantt(
            snapshot(),
            base({
                content: { resource: 'res' },
                report: 'resources',
                resourceRepresentations: [
                    {
                        id: 'res',
                        render: ({ box, load, resource }) => {
                            seen.push(load.buckets.length);
                            return { diagnostics: [], ok: true, value: [{ color: '#000', fontId: 'report', fontSize: 10, kind: 'text', text: `${resource.name}: ${load.buckets.length}`, x: box.x + 6, y: box.y + 16 }] };
                        }
                    }
                ]
            })
        );
        expect(result.ok).toBe(true);
        expect(seen.length).toBe(1);
        expect(seen[0]).toBeGreaterThan(0);
    });

    it('draws a supplied JPEG asset and rejects an alpha PNG', async () => {
        const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x02, 0x00, 0x03, 0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01, 0xff, 0xd9]);
        const out = await exportGantt(
            snapshot(),
            base({
                assets: [{ bytes: jpeg, id: 'logo', mediaType: 'image/jpeg' }],
                content: { taskbar: 'bar' },
                representations: [rep(({ box }) => ({ diagnostics: [], ok: true, value: [{ assetId: 'logo', height: 10, kind: 'image', width: 10, x: box.x, y: box.y }] }))]
            })
        );
        expect(out.ok).toBe(true);
        if (out.ok) expect(text(out.value.bytes)).toContain('data:image/jpeg;base64,');
        const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 2, 0, 0, 0, 2, 8, 6, 0, 0, 0, 0, 0, 0, 0]);
        const alpha = await exportGantt(
            snapshot(),
            base({
                assets: [{ bytes: png, id: 'logo', mediaType: 'image/png' }],
                content: { taskbar: 'bar' },
                representations: [rep(({ box }) => ({ diagnostics: [], ok: true, value: [{ assetId: 'logo', height: 10, kind: 'image', width: 10, x: box.x, y: box.y }] }))]
            })
        );
        expect(alpha.ok).toBe(false);
        if (!alpha.ok) expect(alpha.diagnostics[0]!.code).toBe('export-image-unsupported');
    });
});

describe('exportGantt PDF', () => {
    it('writes a searchable PDF with an embedded font, a ToUnicode map and a valid cross-reference table', async () => {
        const result = await exportGantt(snapshot(), base({ format: 'pdf' }));
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const bytes = result.value.bytes;
        expect(result.value.mediaType).toBe('application/pdf');
        const raw = Buffer.from(bytes).toString('latin1');
        expect(raw.startsWith('%PDF-1.7')).toBe(true);
        expect(raw.trimEnd().endsWith('%%EOF')).toBe(true);
        expect(raw).toContain('/Subtype /Type0');
        expect(raw).toContain('/Encoding /Identity-H');
        expect(raw).toContain('/FontFile2');
        expect(raw).toContain('/ToUnicode');
        expect(raw).toContain('/Count 1');
        // The startxref offset points at the xref table and every entry points at its object.
        const start = Number(/startxref\n(\d+)\n%%EOF/.exec(raw)![1]);
        expect(raw.slice(start, start + 4)).toBe('xref');
        const entries = [...raw.slice(start).matchAll(/(\d{10}) 00000 n /g)].map((match) => Number(match[1]));
        entries.forEach((offset, index) => expect(raw.slice(offset, offset + 12)).toContain(`${index + 1} 0 obj`));
        // The ToUnicode map names the letters of the text drawn ('B' is U+0042).
        expect(raw).toContain('beginbfchar');
        expect(raw).toMatch(/<[0-9A-F]{4}> <0042>/);
        // The page content stream draws hex glyph strings with Tj and clips with W n.
        const streams = [...raw.matchAll(/\/Filter \/FlateDecode \/Length (\d+) >>\nstream\n/g)];
        const content = streams
            .map((match) => {
                const at = (match.index ?? 0) + match[0].length;
                try {
                    return inflateSync(Buffer.from(bytes.subarray(at, at + Number(match[1])))).toString('latin1');
                } catch {
                    return '';
                }
            })
            .find((stream) => stream.includes('BT')) as string;
        expect(content).toContain('Tj');
        expect(content).toContain('re W n');
        expect(content).toContain('/F1');
    });

    it('marks right-to-left text with ActualText and keeps logical ToUnicode', async () => {
        const model = singleTaskModel({ id: 'a', name: 'باب', duration: { value: 1, unit: 'hour' } });
        const result = await exportGantt(snapshotWith(model), base({ format: 'pdf' }));
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const raw = Buffer.from(result.value.bytes).toString('latin1');
        const streams = [...raw.matchAll(/\/Filter \/FlateDecode \/Length (\d+) >>\nstream\n/g)];
        const contents = streams.map((match) => {
            const at = (match.index ?? 0) + match[0].length;
            try {
                return inflateSync(Buffer.from(result.value.bytes.subarray(at, at + Number(match[1])))).toString('latin1');
            } catch {
                return '';
            }
        });
        expect(contents.some((stream) => stream.includes('/ActualText <FEFF0628062706280000'.slice(0, 31)) || stream.includes('/ActualText <FEFF062806270628>'))).toBe(true);
        expect(raw).toMatch(/<[0-9A-F]{4}> <0628>/);
    });

    it('rejects named colors outside the basic set and overflowing provider text in PDF', async () => {
        const color = await exportGantt(snapshot(), base({ background: 'rebeccapurple', format: 'pdf' }));
        expect(color.ok).toBe(false);
        const overflow = await exportGantt(
            snapshot(),
            base({
                content: { cells: [{ columnId: 'name', representationId: 'n' }] },
                format: 'pdf',
                representations: [{ id: 'n', render: ({ box }) => ({ diagnostics: [], ok: true, value: [{ color: '#000', fontId: 'report', fontSize: 12, kind: 'text', text: 'x'.repeat(200), x: box.x, y: box.y + 12 }] }) }]
            })
        );
        expect(overflow.ok).toBe(false);
        if (!overflow.ok) expect(overflow.diagnostics[0]!.code).toBe('export-text-overflow');
    });
});

describe('raster output', () => {
    it('reports an unsupported environment instead of a partial image when no canvas exists', async () => {
        const result = await exportGantt(snapshot(), base({ format: 'png' }));
        expect(result.ok).toBe(false);
        if (!result.ok) {
            expect(result.reason).toBe('unsupported');
            expect(result.diagnostics[0]!.code).toBe('export-raster-unavailable');
        }
    });
});
