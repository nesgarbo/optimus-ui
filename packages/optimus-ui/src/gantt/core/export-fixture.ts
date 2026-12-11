/** Test fixtures of visual output: a synthetic static TrueType font and a hand-built accepted schedule. Not part of the public API. */
import type { GanttFontSource, GanttModel, GanttReadonly, GanttSchedule, GanttSnapshot, GanttTaskSchedule } from '@openng/optimus-ui/types/gantt';
import { instantMs, toInstant } from './io-util';

const u16 = (value: number): number[] => [(value >> 8) & 255, value & 255];
const u32 = (value: number): number[] => [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
const pad4 = (bytes: number[]): number[] => {
    const out = [...bytes];
    while (out.length % 4) out.push(0);
    return out;
};

/** Code point ranges the synthetic font covers: Latin, Hebrew letters, Arabic letters and forms, CJK. */
export const FIXTURE_RANGES: readonly (readonly [number, number])[] = [
    [0x20, 0x7e],
    [0xa0, 0xff],
    [0x2026, 0x2026],
    [0x3000, 0x303f],
    [0x4e00, 0x4e20],
    [0x05d0, 0x05ea],
    [0x0621, 0x064a],
    [0x0660, 0x0669],
    [0xfe70, 0xfefc]
];

export interface FixtureFontOptions {
    readonly cff?: boolean;
    readonly fsType?: number;
    readonly variable?: boolean;
}

/** A minimal static TrueType font: real tables, empty outlines, 600-unit advances. Enough to parse, measure and embed. */
export function fixtureFontBytes(options: FixtureFontOptions = {}): Uint8Array {
    const codePoints: number[] = [];
    for (const [from, to] of FIXTURE_RANGES) for (let cp = from; cp <= to; cp++) codePoints.push(cp);
    const numGlyphs = codePoints.length + 1;
    // cmap format 4: one segment per contiguous range, delta mapping to consecutive glyph ids.
    const segments: { delta: number; end: number; start: number }[] = [];
    codePoints.forEach((cp, index) => {
        const gid = index + 1;
        const last = segments[segments.length - 1];
        if (last && last.end === cp - 1 && gid - cp === last.delta) last.end = cp;
        else segments.push({ delta: gid - cp, end: cp, start: cp });
    });
    segments.push({ delta: 1, end: 0xffff, start: 0xffff });
    const segCount = segments.length;
    const format4 = [
        ...u16(4),
        ...u16(16 + segCount * 8),
        ...u16(0),
        ...u16(segCount * 2),
        ...u16(0),
        ...u16(0),
        ...u16(0),
        ...segments.flatMap((segment) => u16(segment.end)),
        ...u16(0),
        ...segments.flatMap((segment) => u16(segment.start)),
        ...segments.flatMap((segment) => u16(segment.delta & 0xffff)),
        ...segments.flatMap(() => u16(0))
    ];
    const cmap = [...u16(0), ...u16(1), ...u16(3), ...u16(1), ...u32(12), ...format4];
    const head = [
        ...u32(0x00010000),
        ...u32(0x00010000),
        ...u32(0),
        ...u32(0x5f0f3cf5),
        ...u16(0),
        ...u16(1000),
        ...new Array(16).fill(0),
        ...u16(0),
        ...u16(-200 & 0xffff),
        ...u16(900),
        ...u16(900),
        ...u16(0),
        ...u16(8),
        ...u16(2),
        ...u16(0),
        ...u16(0)
    ];
    const hhea = [...u32(0x00010000), ...u16(900), ...u16(-200 & 0xffff), ...u16(0), ...u16(900), ...u16(0), ...u16(0), ...u16(900), ...u16(1), ...u16(0), ...u16(0), ...new Array(8).fill(0), ...u16(0), ...u16(numGlyphs)];
    const maxp = [...u32(0x00010000), ...u16(numGlyphs)];
    const hmtx = Array.from({ length: numGlyphs }, () => [...u16(600), ...u16(0)]).flat();
    const loca = Array.from({ length: numGlyphs + 1 }, () => u16(0)).flat();
    const os2 = [...u16(2), ...new Array(6).fill(0), ...u16(options.fsType ?? 0), ...new Array(78).fill(0), ...u16(700), ...new Array(6).fill(0)];
    const tables: [string, number[]][] = [
        ['OS/2', os2],
        ['cmap', cmap],
        ['glyf', [0, 0, 0, 0]],
        ['head', head],
        ['hhea', hhea],
        ['hmtx', hmtx],
        ['loca', loca],
        ['maxp', maxp]
    ];
    if (options.variable) tables.push(['fvar', new Array(16).fill(0)]);
    tables.sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const directoryEnd = 12 + tables.length * 16;
    let offset = directoryEnd;
    const directory: number[] = [];
    const body: number[] = [];
    for (const [tag, data] of tables) {
        const padded = pad4(data);
        directory.push(...[...tag].map((char) => char.charCodeAt(0)), ...u32(0), ...u32(offset), ...u32(data.length));
        body.push(...padded);
        offset += padded.length;
    }
    const header = [...u32(options.cff ? 0x4f54544f : 0x00010000), ...u16(tables.length), ...u16(128), ...u16(3), ...u16(tables.length * 16 - 128 < 0 ? 0 : tables.length * 16 - 128)];
    return new Uint8Array([...header, ...directory, ...body]);
}

export function fixtureFont(overrides: Partial<GanttFontSource> & FixtureFontOptions = {}): GanttFontSource {
    const { cff, fsType, variable, ...source } = overrides;
    return { bytes: fixtureFontBytes({ cff, fsType, variable }), embedding: 'permitted', family: 'Fixture Sans', id: 'report', style: 'normal', weight: 400, ...source };
}

const DAY = 86_400_000;

/**
 * A hand-built accepted schedule: every task starts a day after the previous one in outline order unless it is manual, in which case its
 * authored dates win. Summaries span their children. The work assignment contributes one 8 h period.
 */
export function syntheticSchedule(model: GanttModel, status: GanttSchedule['status'] = 'complete'): GanttSchedule {
    const anchor = instantMs(model.projects[0]!.anchor);
    const tasks: GanttTaskSchedule[] = [];
    const spans = new Map<string, { finish: number; start: number }>();
    let day = 0;
    for (const task of model.tasks) {
        if (task.kind === 'summary') continue;
        let start: number;
        let finish: number;
        if (task.mode === 'manual' && task.start && task.finish) {
            start = instantMs(task.start);
            finish = instantMs(task.finish);
        } else {
            start = anchor + day * DAY;
            finish = start + (task.kind === 'milestone' ? 0 : 9 * 3_600_000);
            day++;
        }
        spans.set(task.id, { finish, start });
    }
    for (const task of model.tasks) {
        if (task.kind !== 'summary') continue;
        const children = model.tasks.filter((child) => child.parentId === task.id);
        const found = children.map((child) => spans.get(child.id)).filter(Boolean) as { finish: number; start: number }[];
        if (found.length) spans.set(task.id, { finish: Math.max(...found.map((span) => span.finish)), start: Math.min(...found.map((span) => span.start)) });
    }
    for (const task of model.tasks) {
        const span = spans.get(task.id);
        const entry: GanttTaskSchedule = {
            critical: task.id === 'build' ? 'driving' : 'none',
            drivingDependencyIds: [],
            reasons: [],
            segments: [],
            status: task.mode === 'manual' ? 'manual' : 'scheduled',
            task: { projectId: task.projectId, taskId: task.id },
            ...(span ? { finish: toInstant(span.finish), start: toInstant(span.start) } : {}),
            ...(task.duration ? { duration: task.duration as never } : {})
        } as GanttTaskSchedule;
        tasks.push(entry);
    }
    const build = spans.get('build');
    return {
        assignments: build
            ? model.assignments.map((assignment) => ({
                  assignment: { assignmentId: assignment.id, projectId: assignment.projectId } as never,
                  periods: [{ range: { end: toInstant(build.finish), start: toInstant(build.start) }, units: '1', work: { unit: 'second', value: '28800' } }]
              }))
            : [],
        context: { calculationVersion: 'test', epoch: 1, instanceId: 'test', requestId: 'test' } as never,
        dependencies: [],
        diagnostics: [],
        overloads: [],
        status,
        tasks
    } as GanttSchedule;
}

export function snapshotWith(model: GanttModel, status: GanttSchedule['status'] = 'complete', snapshotStatus?: GanttSnapshot['status']): GanttReadonly<GanttSnapshot> {
    const schedule = syntheticSchedule(model, status);
    return { canRedo: false, canUndo: false, diagnostics: [], dirty: false, model, schedule, status: snapshotStatus ?? (status === 'conflicted' ? 'conflicted' : 'ready') } as unknown as GanttReadonly<GanttSnapshot>;
}
