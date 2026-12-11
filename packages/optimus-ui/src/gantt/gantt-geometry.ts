import type { GanttAxis } from './gantt-axis';

/** Measures the width in px of a label at a font size. The Angular layer passes a canvas measurer; tests pass a fixed one. */
export type GanttTextMeter = (text: string, fontSizePx: number) => number;

/** A rough width when there is no canvas (the server, a test): about 0.56 em per character. */
export const estimateTextWidth: GanttTextMeter = (text, fontSizePx) => text.length * fontSizePx * 0.56;

/** A canvas based meter (browser only); `null` where there is no canvas. */
export function canvasTextMeter(font: () => string): GanttTextMeter | null {
    if (typeof document === 'undefined') return null;
    let context: CanvasRenderingContext2D | null = null;
    try {
        context = document.createElement('canvas').getContext('2d');
    } catch {
        context = null;
    }
    if (!context) return null;
    const canvas = context;
    return (text, fontSizePx) => {
        canvas.font = font().replace(/\d+(\.\d+)?px/, `${fontSizePx}px`);
        return canvas.measureText(text).width;
    };
}

/** One segment of a split task, positioned inside its bar. */
export interface GanttSegmentLayout {
    readonly progress: number;
    readonly segmentId: string;
    /** Offset in px from the start of the bar. */
    readonly start: number;
    readonly width: number;
}

/** The placement of a bar in its row. */
export interface GanttBarLayout {
    /** The size of the diamond of a milestone. */
    readonly diamond: number;
    readonly height: number;
    /** Offset from the inline start of the timeline content. */
    readonly left: number;
    /** The x of the later (higher) and earlier (lower) end of what is painted; a milestone paints its diamond only. Dependency lines join these. */
    readonly paintEnd: number;
    readonly paintStart: number;
    readonly segments: readonly GanttSegmentLayout[];
    readonly timeDirection: 'forward' | 'reverse';
    /** Offset in px from the top of the row. */
    readonly top: number;
    readonly width: number;
}

/** The label of a bar: where it sits and how big its box is. */
export interface GanttLabelLayout {
    readonly hidden: boolean;
    readonly offset: number;
    readonly placement: 'inside' | 'outside';
    readonly recovered: boolean;
    readonly short: boolean;
    readonly width: number;
}

export interface GanttBarInput {
    readonly axis: GanttAxis;
    readonly finish: number;
    readonly kind: 'task' | 'summary' | 'milestone' | 'extension';
    /** Completion from 0 to 100. */
    readonly progress: number;
    readonly rowHeight: number;
    readonly segments: readonly { readonly finish: number; readonly id: string; readonly start: number }[];
    readonly start: number;
}

/** The share of a row a bar takes: 2/3 (24 px in a 36 px row). */
export const BAR_RATIO = 2 / 3;

/** The narrowest a task or a milestone is drawn, in px (a bar is never narrower than its own height either). */
export const MIN_BAR_WIDTH = 20;

/** A bar narrower than this is `short` (a milestone never is). */
export const SHORT_BAR_WIDTH = 96;

/**
 * Places a bar like the original: the span between the pixel positions of its start and finish, at least as wide as the bar is high (and 20 px) unless it is a summary;
 * a milestone is a square (its diamond) of that least width centered on its start. A bar with segments spans them all.
 */
export function layoutBar(input: GanttBarInput): GanttBarLayout {
    const { axis, rowHeight } = input;
    const height = rowHeight * BAR_RATIO;
    const top = (rowHeight - height) / 2;
    const reverse = axis.reverse;
    const a = axis.toX(input.start);
    const b = axis.toX(input.finish);
    const span = Math.abs(b - a);
    const diamond = height * (Math.SQRT2 / 2);
    const timeDirection = reverse ? 'reverse' : 'forward';
    if (input.kind === 'milestone') {
        const width = Math.max(MIN_BAR_WIDTH, height);
        return { diamond, height, left: a - width / 2, paintEnd: a + height / 2, paintStart: a - height / 2, segments: [], timeDirection, top, width };
    }
    const width = input.kind === 'summary' ? span : Math.max(MIN_BAR_WIDTH, height, span);
    const own = reverse ? a - width : a;
    const parts = input.segments.map((segment) => {
        const sa = axis.toX(segment.start);
        const sb = axis.toX(segment.finish);
        return { id: segment.id, start: Math.min(sa, sb), width: Math.abs(sb - sa) };
    });
    const left = parts.reduce((least, part) => Math.min(least, part.start), own);
    const right = parts.reduce((most, part) => Math.max(most, part.start + part.width), own + width);
    const segments: GanttSegmentLayout[] = [];
    if (parts.length > 0) {
        let remaining = (Math.max(0, Math.min(100, input.progress)) / 100) * parts.reduce((sum, part) => sum + part.width, 0);
        for (const part of parts) {
            const consumed = Math.max(0, Math.min(part.width, remaining));
            remaining -= consumed;
            segments.push({ progress: part.width > 0 ? (consumed / part.width) * 100 : 0, segmentId: part.id, start: part.start - left, width: part.width });
        }
    }
    return { diamond, height, left, paintEnd: right, paintStart: left, segments, timeDirection, top, width: right - left };
}

/** Whether a bar of a layout is `short` (narrower than 96 px; a milestone never is). */
export const isShortBar = (layout: Pick<GanttBarLayout, 'width'>, kind: GanttBarInput['kind']): boolean => kind !== 'milestone' && layout.width < SHORT_BAR_WIDTH;

/** A rectangle the label of a bar must not cover: a stroke of a dependency line, widened by the line's reach (px, in the content coordinates of the Timeline). */
export interface GanttStroke {
    readonly bottom: number;
    readonly left: number;
    readonly right: number;
    readonly top: number;
}

export interface GanttLabelInput {
    /** The bar's layout in the row. */
    readonly layout: GanttBarLayout;
    readonly kind: GanttBarInput['kind'];
    readonly meter: GanttTextMeter;
    /** Whether the bar has no template of its own (the original only hides labels of plain bars). */
    readonly plain: boolean;
    /** The root font size in px (the label size follows `rem`). */
    readonly rem: number;
    /** The row's height and its top in the content of the Timeline. */
    readonly rowHeight: number;
    readonly rowTop: number;
    /** The strokes of the dependency lines (every row), sorted by `left`. */
    readonly strokes: readonly GanttStroke[];
    readonly text: string;
    /** The visible part of the content, in the same x coordinates as the layout (`null` before it is measured). */
    readonly viewport: { readonly end: number; readonly start: number } | null;
    /** Whether the two dependency handles exist next to the bar. */
    readonly handles: boolean;
}

/** A free stretch of the row's x axis the label may take. */
interface Range {
    readonly end: number;
    readonly side: 'after' | 'before' | 'gap' | 'inside';
    readonly start: number;
}

const length = (range: Range): number => range.end - range.start;
const longest = (ranges: readonly Range[]): Range | undefined => ranges.reduce<Range | undefined>((best, range) => (!best || length(range) > length(best) ? range : best), undefined);

/** The font size of a label in px: `min(.875rem, 60% of the row)`, a summary's `min(.75rem, 40% of the row)`. */
export function labelFontSize(kind: GanttBarInput['kind'], rowHeight: number, rem: number): number {
    return kind === 'summary' ? Math.min(0.75 * rem, rowHeight * 0.4) : Math.min(0.875 * rem, rowHeight * 0.6);
}

/** Cuts a range at the strokes that cross the label's line, keeping the stretches that are free; those next to the bar come first. */
function cutAtStrokes(range: Range, strokes: readonly GanttStroke[]): Range[] {
    const pieces: Range[] = [];
    let cursor = range.start;
    for (const stroke of strokes) {
        const from = Math.floor(stroke.left);
        const to = Math.ceil(stroke.right);
        if (from >= range.end) break;
        if (to <= cursor) continue;
        if (from > cursor) pieces.push({ ...range, end: from, start: cursor });
        cursor = to;
    }
    if (cursor < range.end) pieces.push({ ...range, start: cursor });
    return range.side === 'before' ? pieces.reverse() : pieces;
}

/**
 * Decides where the label of a bar goes, as the original's measuring pass does: inside the visible part of the bar when its text fits, else in the first free stretch
 * beside it (past the dependency handles, clear of the dependency lines, on the later side of time first), else beside the handles-free bar (`recovered`), else the
 * longest stretch there is. A label that cannot get the room of four letters is hidden. Hover and tooltip states of the original are not part of this static pass.
 */
export function layoutLabel(input: GanttLabelInput): GanttLabelLayout {
    const { layout, kind, plain } = input;
    const short = isShortBar(layout, kind);
    const reverse = layout.timeDirection === 'reverse';
    const font = labelFontSize(kind, input.rowHeight, input.rem);
    // The browser lays boxes out on a 1/64 px grid and reads the room of a bar from its whole-pixel client width: the same grid here gives the same offsets.
    const snap = (value: number): number => Math.floor(value * 64) / 64;
    const barStart = snap(layout.left);
    const barWidth = snap(layout.width);
    const padding = kind === 'summary' ? 0 : snap(Math.min(6, barWidth * 0.1));
    const box = padding * 2;
    const textWidth = Math.ceil(input.meter(input.text, font));
    const need = textWidth + box;
    const barEnd = barStart + barWidth;
    const clientEnd = barStart + Math.round(barWidth);
    const viewport = input.viewport ?? { end: barEnd + need + 8 + 20 + 6, start: Math.min(0, barStart) };
    const empty: GanttLabelLayout = { hidden: true, offset: 0, placement: 'inside', recovered: false, short, width: 0 };
    if (viewport.end <= viewport.start) return empty;
    const inside: Range = { end: Math.floor(Math.min(viewport.end, clientEnd)), side: 'inside', start: Math.ceil(Math.max(viewport.start, barStart)) };
    // The dependency lines that run through the line of the label.
    const center = input.rowTop + layout.top + (kind === 'summary' ? (layout.height * 0.6667) / 2 : layout.height / 2);
    const half = font / 2;
    const strokes = input.strokes.filter((stroke) => stroke.top < center + half && stroke.bottom > center - half);
    const handleSize = Math.min(20, input.rowHeight);
    const finishHandle = Math.round(reverse ? layout.left - 8 - handleSize : layout.left + layout.width + 8);
    const startHandle = Math.round(reverse ? layout.left + layout.width + 8 : layout.left - 8 - handleSize);
    const around = (boxes: readonly { left: number; right: number }[]): Range[] => {
        const least = Math.min(barStart, ...boxes.map((item) => item.left));
        const most = Math.max(barEnd, ...boxes.map((item) => item.right));
        const before: Range = { end: Math.floor(Math.min(viewport.end, least - Math.max(0, 6 - padding))), side: 'before', start: Math.ceil(viewport.start) };
        const after: Range = { end: Math.floor(viewport.end), side: 'after', start: Math.ceil(Math.max(viewport.start, most + Math.max(0, 6 - padding))) };
        return (reverse ? [before, after] : [after, before]).flatMap((range) => cutAtStrokes(range, strokes));
    };
    const handleBoxes = input.handles
        ? [
              { left: startHandle, right: startHandle + handleSize },
              { left: finishHandle, right: finishHandle + handleSize }
          ]
        : [];
    const beside = around(handleBoxes);
    const split = layout.segments.length > 0;
    const pieces: Range[] = [];
    if (split) {
        const parts = layout.segments
            .map((segment) => ({ end: Math.floor(Math.min(inside.end, barStart + segment.start + segment.width)), side: 'inside' as const, start: Math.ceil(Math.max(inside.start, barStart + segment.start)) }))
            .filter((range) => length(range) > 0)
            .sort((a, b) => a.start - b.start);
        let cursor = inside.start;
        const gaps: Range[] = [];
        if (parts.length > 0) {
            for (const part of parts) {
                if (part.start > cursor) gaps.push({ end: part.start, side: 'gap', start: cursor });
                cursor = Math.max(cursor, part.end);
            }
            if (inside.end > cursor) gaps.push({ end: inside.end, side: 'gap', start: cursor });
        }
        pieces.push(...gaps, ...parts);
    } else pieces.push(inside);
    const tryInside = kind !== 'milestone' && !split;
    const candidates = tryInside ? [inside, ...beside] : [...beside, ...pieces];
    const firstFit = tryInside && length(inside) >= need ? inside : (beside.find((range) => length(range) >= need) ?? (split ? pieces.find((range) => length(range) >= need) : undefined));
    // Handles are hidden until the pointer is over the bar: a label that fits only beside the bar itself is `recovered` there.
    const bare = input.handles && !firstFit && plain ? longest(around([])) : undefined;
    const recovered = bare && length(bare) >= need ? bare : undefined;
    const chosen = firstFit ?? recovered ?? longest(candidates) ?? inside;
    const width = Math.max(0, Math.min(need, length(chosen)));
    // The region's edge the label sits against: the end next to the bar for a stretch on the earlier side, else the start.
    const start = chosen.side === 'before' ? chosen.end - width : chosen.start;
    const available = Math.max(0, width - box);
    const tooNarrow = plain && input.text.trim() !== '' && textWidth > available && available < font * 4;
    const hidden = barEnd <= viewport.start || barStart >= viewport.end || (split && pieces.length === 0 && chosen.side === 'inside') || tooNarrow;
    return { hidden, offset: start - barStart, placement: chosen.side === 'inside' ? 'inside' : 'outside', recovered: recovered !== undefined, short, width };
}

/** The handles that start a dependency, in px from the inline start of the row: 8 px beside the bar, `min(20, row height)` wide. */
export function linkHandleOffsets(layout: GanttBarLayout, rowHeight: number): { finish: number; reverse: boolean; start: number } {
    const size = Math.min(20, rowHeight);
    const reverse = layout.timeDirection === 'reverse';
    const later = reverse ? -8 - size : layout.width + 8;
    const earlier = reverse ? layout.width + 8 : -8 - size;
    return { finish: Math.round(layout.left + later), reverse, start: Math.round(layout.left + earlier) };
}

/** The four relationships. */
export type GanttLinkType = 'FS' | 'SS' | 'FF' | 'SF';

/** The endpoint of each task a relationship joins: [predecessor edge, successor edge]. */
export const LINK_EDGES: Readonly<Record<GanttLinkType, readonly ['start' | 'finish', 'start' | 'finish']>> = {
    FF: ['finish', 'finish'],
    FS: ['finish', 'start'],
    SF: ['start', 'finish'],
    SS: ['start', 'start']
};

/** The x of an edge of a bar (a milestone's two edges are the points of its diamond): the finish is the later end in forward time, the earlier one in reverse time. */
export function edgeX(layout: Pick<GanttBarLayout, 'paintEnd' | 'paintStart' | 'timeDirection'>, edge: 'start' | 'finish'): number {
    const reverse = layout.timeDirection === 'reverse';
    const late = reverse ? layout.paintStart : layout.paintEnd;
    const early = reverse ? layout.paintEnd : layout.paintStart;
    return edge === 'finish' ? late : early;
}

/** The y of the line of a row's bar: its middle, a summary's lower third (its bar is the lower third of the row's bar). */
export function lineY(kind: GanttBarInput['kind'], rowTop: number, rowHeight: number, barHeight = rowHeight * BAR_RATIO): number {
    return rowTop + rowHeight / 2 + (kind === 'summary' ? barHeight / 3 : 0);
}

/**
 * The points of the line of a dependency, as `[x, y]` pairs in the logical (inline start) axis, exactly as the original draws it. It leaves the predecessor 12 px past
 * the joined edge and enters the successor 12 px short of its joined edge; when the two ends face each other and the exit is not past the entry the line goes
 * straight down, otherwise it goes round through the edge of the successor's row that faces the predecessor (`between`).
 */
export function routeDependency(
    type: GanttLinkType,
    from: Pick<GanttBarLayout, 'paintEnd' | 'paintStart'>,
    to: Pick<GanttBarLayout, 'paintEnd' | 'paintStart'>,
    ys: { readonly between: number; readonly from: number; readonly to: number },
    reverse: boolean
): [number, number][] {
    const fromFinish = (type[0] === 'F') !== reverse;
    const toFinish = (type[1] === 'F') !== reverse;
    const x1 = fromFinish ? from.paintEnd : from.paintStart;
    const x2 = toFinish ? to.paintEnd : to.paintStart;
    const exit = x1 + (fromFinish ? 12 : -12);
    const entry = x2 + (toFinish ? 12 : -12);
    const straight = fromFinish !== toFinish && (fromFinish ? exit <= entry : exit >= entry);
    return straight
        ? [
              [x1, ys.from],
              [exit, ys.from],
              [exit, ys.to],
              [x2, ys.to]
          ]
        : [
              [x1, ys.from],
              [exit, ys.from],
              [exit, ys.between],
              [entry, ys.between],
              [entry, ys.to],
              [x2, ys.to]
          ];
}

/** The strokes of a dependency line, as the original measures them: each segment widened by 5 px sideways and 4 px up and down. */
export function lineStrokes(points: readonly [number, number][]): GanttStroke[] {
    const strokes: GanttStroke[] = [];
    for (let index = 1; index < points.length; index += 1) {
        const [x1, y1] = points[index - 1];
        const [x2, y2] = points[index];
        strokes.push({ bottom: Math.max(y1, y2) + 4, left: Math.min(x1, x2) - 5, right: Math.max(x1, x2) + 5, top: Math.min(y1, y2) - 4 });
    }
    return strokes;
}

/** `x,y x,y ...` for an SVG polyline, mirrored when the layout is right-to-left (the SVG's x axis starts at the physical left). */
export function polylinePoints(points: readonly [number, number][], width: number, rtl: boolean): string {
    return points.map(([x, y]) => `${rtl ? width - x : x},${y}`).join(' ');
}
