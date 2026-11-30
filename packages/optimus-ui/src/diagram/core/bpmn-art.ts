/**
 * Original vector artwork of the BPMN symbols: event rings and trigger markers, task icons, activity markers, gateways, data
 * artifacts, groups and annotations. Paints are the `nodeFill` and `currentColor` tokens, so the artwork follows the theme.
 *
 * @module diagram/core/bpmn-art
 */
import type { DiagramPoint, DiagramSymbolGraphic } from '@openng/optimus-ui/types/diagram';

type Paint = Pick<DiagramSymbolGraphic, 'fill' | 'stroke' | 'strokeWidth' | 'strokeDash' | 'opacity'>;
type G = DiagramSymbolGraphic;

const BODY: Paint = { fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 2 };
const LINE: Paint = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 };
const INK: Paint = { fill: 'currentColor', stroke: 'currentColor', strokeWidth: 1 };
const CUT: Paint = { fill: 'none', stroke: 'nodeFill', strokeWidth: 1.5 };

const n = (v: number): number => Math.round(v * 100) / 100;
const path = (key: string, d: string, paint: Paint = BODY): G => ({ kind: 'path', key, d, ...paint });
const rect = (key: string, x: number, y: number, width: number, height: number, paint: Paint = BODY, rx?: number): G => ({ kind: 'rect', key, x: n(x), y: n(y), width: n(width), height: n(height), ...(rx ? { rx } : {}), ...paint });
const circle = (key: string, cx: number, cy: number, r: number, paint: Paint = BODY): G => ({ kind: 'ellipse', key, cx: n(cx), cy: n(cy), rx: n(r), ry: n(r), ...paint });

/** A closed or open polyline through unit coordinates scaled by `r` around `(cx, cy)`. */
function poly(cx: number, cy: number, r: number, points: readonly (readonly [number, number])[], close = true): string {
    return points.map(([x, y], i) => `${i ? 'L' : 'M'} ${n(cx + x * r)} ${n(cy + y * r)}`).join(' ') + (close ? ' Z' : '');
}

/** An open arc through cubic segments of at most 90 degrees, clockwise on a y-down canvas. */
function arc(cx: number, cy: number, r: number, from: number, to: number): string {
    const steps = Math.ceil(Math.abs(to - from) / 90);
    const step = ((to - from) / steps) * (Math.PI / 180);
    const k = (4 / 3) * Math.tan(step / 4);
    let a = (from * Math.PI) / 180;
    let d = `M ${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;

    for (let i = 0; i < steps; i++) {
        const b = a + step;
        const c1 = [cx + r * (Math.cos(a) - k * Math.sin(a)), cy + r * (Math.sin(a) + k * Math.cos(a))];
        const c2 = [cx + r * (Math.cos(b) + k * Math.sin(b)), cy + r * (Math.sin(b) - k * Math.cos(b))];

        d += ` C ${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(cx + r * Math.cos(b))} ${n(cy + r * Math.sin(b))}`;
        a = b;
    }

    return d;
}

export type BpmnMarkerPaint = 'catch' | 'throw';

const PENTAGON = Array.from({ length: 5 }, (_, i): [number, number] => [Math.cos(-Math.PI / 2 + (i * 2 * Math.PI) / 5), Math.sin(-Math.PI / 2 + (i * 2 * Math.PI) / 5)]);

/** The trigger marker of an event, drawn inside a circle of radius `r` around `(cx, cy)`. Catch markers are outlined; throw markers are solid. */
export function bpmnTriggerMarker(trigger: string, cx: number, cy: number, r: number, mode: BpmnMarkerPaint): G[] {
    const solid = mode === 'throw';
    const paint: Paint = solid ? INK : { ...LINE, fill: 'none' };
    const cut: Paint = solid ? CUT : LINE;
    const k = (s: string) => `marker-${s}`;

    switch (trigger) {
        case 'message':
            return [
                rect(k('body'), cx - r, cy - r * 0.68, r * 2, r * 1.36, paint),
                path(
                    k('flap'),
                    poly(
                        cx,
                        cy,
                        r,
                        [
                            [-1, -0.68],
                            [0, 0.1],
                            [1, -0.68]
                        ],
                        false
                    ),
                    cut
                )
            ];

        case 'timer': {
            const ticks = Array.from({ length: 12 }, (_, i) => {
                const a = (i * Math.PI) / 6;
                const inner = i % 3 === 0 ? 0.72 : 0.84;

                return `M ${n(cx + Math.sin(a) * r * inner)} ${n(cy - Math.cos(a) * r * inner)} L ${n(cx + Math.sin(a) * r * 0.97)} ${n(cy - Math.cos(a) * r * 0.97)}`;
            }).join(' ');

            return [
                circle(k('face'), cx, cy, r, { ...LINE, fill: 'none' }),
                path(k('ticks'), ticks, { ...LINE, strokeWidth: 1 }),
                path(
                    k('hands'),
                    poly(
                        cx,
                        cy,
                        r,
                        [
                            [0, -0.62],
                            [0, 0],
                            [0.42, 0.2]
                        ],
                        false
                    ),
                    LINE
                )
            ];
        }

        case 'signal':
            return [
                path(
                    k('triangle'),
                    poly(cx, cy + r * 0.05, r, [
                        [0, -0.95],
                        [1, 0.8],
                        [-1, 0.8]
                    ]),
                    paint
                )
            ];

        case 'conditional': {
            const lines = [-0.5, -0.1, 0.3, 0.7].map((y) => `M ${n(cx - r * 0.45)} ${n(cy + y * r)} L ${n(cx + r * 0.45)} ${n(cy + y * r)}`).join(' ');

            return [rect(k('page'), cx - r * 0.72, cy - r * 0.95, r * 1.44, r * 1.9, { ...LINE, fill: 'none' }), path(k('lines'), lines, { ...LINE, strokeWidth: 1.2 })];
        }

        case 'error':
            return [
                path(
                    k('bolt'),
                    poly(cx, cy, r, [
                        [-0.92, 0.92],
                        [-0.5, -0.6],
                        [0.05, 0.2],
                        [0.45, -0.92],
                        [0.92, 0.85],
                        [0.36, 0],
                        [-0.1, 0.76]
                    ]),
                    paint
                )
            ];

        case 'escalation':
            return [
                path(
                    k('arrow'),
                    poly(cx, cy, r, [
                        [0, -1],
                        [0.9, 0.92],
                        [0, 0.32],
                        [-0.9, 0.92]
                    ]),
                    paint
                )
            ];

        case 'cancel':
            return [
                path(
                    k('cross'),
                    poly(cx, cy, r, [
                        [-0.92, -0.5],
                        [-0.5, -0.92],
                        [0, -0.42],
                        [0.5, -0.92],
                        [0.92, -0.5],
                        [0.42, 0],
                        [0.92, 0.5],
                        [0.5, 0.92],
                        [0, 0.42],
                        [-0.5, 0.92],
                        [-0.92, 0.5],
                        [-0.42, 0]
                    ]),
                    paint
                )
            ];

        case 'compensation':
            return [
                path(
                    k('rewind'),
                    poly(cx, cy, r, [
                        [0.05, 0],
                        [1, -0.8],
                        [1, 0.8]
                    ]) +
                        ' ' +
                        poly(cx, cy, r, [
                            [-1, 0],
                            [0.05, -0.8],
                            [0.05, 0.8]
                        ]),
                    paint
                )
            ];

        case 'link':
            return [
                path(
                    k('arrow'),
                    poly(cx, cy, r, [
                        [-1, -0.4],
                        [0.1, -0.4],
                        [0.1, -0.92],
                        [1, 0],
                        [0.1, 0.92],
                        [0.1, 0.4],
                        [-1, 0.4]
                    ]),
                    paint
                )
            ];

        case 'multiple':
            return [path(k('pentagon'), poly(cx, cy + r * 0.05, r, PENTAGON), solid ? INK : { ...LINE, fill: 'none' })];

        case 'parallelMultiple':
            return [
                path(
                    k('plus'),
                    poly(cx, cy, r, [
                        [-0.26, -1],
                        [0.26, -1],
                        [0.26, -0.26],
                        [1, -0.26],
                        [1, 0.26],
                        [0.26, 0.26],
                        [0.26, 1],
                        [-0.26, 1],
                        [-0.26, 0.26],
                        [-1, 0.26],
                        [-1, -0.26],
                        [-0.26, -0.26]
                    ]),
                    { ...LINE, fill: 'none' }
                )
            ];

        case 'terminate':
            return [circle(k('dot'), cx, cy, r * 0.8, INK)];

        default:
            return [];
    }
}

export interface BpmnEventArt {
    position: 'start' | 'intermediateCatch' | 'intermediateThrow' | 'end';
    trigger: string;
    /** Dashed rings. */
    nonInterrupting?: boolean;
}

/** An event ring of radius `ring` at `(cx, cy)` with its marker. Used at full size and as the miniature of a collapsed event subprocess. */
export function bpmnEventGraphics(art: BpmnEventArt, cx: number, cy: number, ring: number, prefix = ''): G[] {
    const dash = art.nonInterrupting ? [4, 3] : undefined;
    const ringPaint = (width: number): Paint => ({ ...BODY, strokeWidth: width, ...(dash ? { strokeDash: dash } : {}) });
    const key = (s: string) => `${prefix}${s}`;
    const graphics: G[] = [];

    if (art.position === 'start') graphics.push(circle(key('ring'), cx, cy, ring, ringPaint(2)));
    else if (art.position === 'end') graphics.push(circle(key('ring'), cx, cy, ring, ringPaint(4)));
    else graphics.push(circle(key('ring'), cx, cy, ring, ringPaint(2)), circle(key('inner'), cx, cy, ring - Math.max(2.5, ring * 0.17), { ...BODY, fill: 'none', strokeWidth: 1.5, ...(dash ? { strokeDash: dash } : {}) }));

    const mode: BpmnMarkerPaint = art.position === 'intermediateThrow' || art.position === 'end' ? 'throw' : 'catch';
    const r = ring * (art.position === 'start' ? 0.5 : 0.46);

    for (const g of bpmnTriggerMarker(art.trigger, cx, cy, r, art.trigger === 'terminate' ? 'throw' : mode)) graphics.push({ ...g, key: key(g.key) });

    return graphics;
}

/** The boundary event: a double ring around the marker, with dashed rings when it does not interrupt. */
export function bpmnBoundaryGraphics(trigger: string, interrupting: boolean): G[] {
    return bpmnEventGraphics({ position: 'intermediateCatch', trigger, nonInterrupting: !interrupting }, 20, 20, 18);
}

// ---- activities --------------------------------------------------------------------------------------------------------

/** Task type icons live in a 22 by 22 box at the top-left of the task. */
export function bpmnTaskIcon(task: string): G[] {
    const x0 = 8;
    const y0 = 8;
    const k = (s: string) => `icon-${s}`;

    switch (task) {
        case 'user':
            return [circle(k('head'), x0 + 8, y0 + 5, 3.6, LINE), path(k('body'), `M ${x0 + 1} ${y0 + 19} C ${x0 + 1} ${y0 + 11} ${x0 + 15} ${y0 + 11} ${x0 + 15} ${y0 + 19} Z`, LINE)];

        case 'service': {
            const cx = x0 + 9;
            const cy = y0 + 9;
            const pts: string[] = [];

            for (let i = 0; i < 16; i++) {
                const a = (i * Math.PI) / 8 - Math.PI / 16;
                const radius = i % 2 === 0 ? 8.6 : 6.4;
                const a2 = a + Math.PI / 16;

                pts.push(`${i ? 'L' : 'M'} ${n(cx + Math.cos(a) * radius)} ${n(cy + Math.sin(a) * radius)} L ${n(cx + Math.cos(a2) * radius)} ${n(cy + Math.sin(a2) * radius)}`);
            }

            return [path(k('gear'), pts.join(' ') + ' Z', LINE), circle(k('hub'), cx, cy, 2.7, LINE)];
        }

        case 'send':
            return [rect(k('mail'), x0, y0 + 3, 18, 12, INK), path(k('flap'), `M ${x0} ${y0 + 3} L ${x0 + 9} ${y0 + 10} L ${x0 + 18} ${y0 + 3}`, CUT)];

        case 'receive':
            return [rect(k('mail'), x0, y0 + 3, 18, 12, LINE), path(k('flap'), `M ${x0} ${y0 + 3} L ${x0 + 9} ${y0 + 10} L ${x0 + 18} ${y0 + 3}`, LINE)];

        case 'manual':
            return [
                path(
                    k('hand'),
                    `M ${x0 + 1} ${y0 + 9} L ${x0 + 1} ${y0 + 6.5} Q ${x0 + 1} ${y0 + 5} ${x0 + 2.8} ${y0 + 5} L ${x0 + 9} ${y0 + 5} L ${x0 + 14} ${y0 + 5} Q ${x0 + 16} ${y0 + 5} ${x0 + 16} ${y0 + 7} Q ${x0 + 16} ${y0 + 8.6} ${x0 + 14} ${y0 + 8.6} L ${x0 + 11} ${y0 + 8.6} L ${x0 + 17} ${y0 + 8.6} Q ${x0 + 19} ${y0 + 8.6} ${x0 + 19} ${y0 + 10.4} Q ${x0 + 19} ${y0 + 12} ${x0 + 17} ${y0 + 12} L ${x0 + 17.5} ${y0 + 12} Q ${x0 + 19} ${y0 + 12} ${x0 + 19} ${y0 + 13.8} Q ${x0 + 19} ${y0 + 15.4} ${x0 + 17} ${y0 + 15.4} L ${x0 + 12} ${y0 + 15.4} Q ${x0 + 12} ${y0 + 19} ${x0 + 8} ${y0 + 19} L ${x0 + 4} ${y0 + 19} Q ${x0 + 1} ${y0 + 19} ${x0 + 1} ${y0 + 15} Z`,
                    LINE
                )
            ];

        case 'script':
            return [
                path(
                    k('page'),
                    `M ${x0 + 3} ${y0} L ${x0 + 17} ${y0} Q ${x0 + 14} ${y0 + 3} ${x0 + 17} ${y0 + 8} L ${x0 + 17} ${y0 + 16} Q ${x0 + 17} ${y0 + 19} ${x0 + 14} ${y0 + 19} L ${x0 + 1} ${y0 + 19} Q ${x0 + 4} ${y0 + 16} ${x0 + 3} ${y0 + 12} Z`,
                    LINE
                ),
                path(k('lines'), `M ${x0 + 6} ${y0 + 4} L ${x0 + 13} ${y0 + 4} M ${x0 + 6} ${y0 + 8} L ${x0 + 13} ${y0 + 8} M ${x0 + 6} ${y0 + 12} L ${x0 + 11} ${y0 + 12}`, { ...LINE, strokeWidth: 1.1 })
            ];

        case 'businessRule':
            return [rect(k('table'), x0, y0 + 1, 18, 16, LINE), rect(k('header'), x0, y0 + 1, 18, 5, INK), path(k('grid'), `M ${x0} ${y0 + 11} L ${x0 + 18} ${y0 + 11} M ${x0 + 7} ${y0 + 6} L ${x0 + 7} ${y0 + 17}`, LINE)];

        default:
            return [];
    }
}

export interface BpmnActivityMarkers {
    loop?: 'standard' | 'sequential' | 'parallel';
    compensation?: boolean;
    adHoc?: boolean;
    collapsed?: boolean;
}

/** Markers share one centered row at the bottom edge, 12 units wide each. */
export function bpmnActivityMarkers(width: number, height: number, markers: BpmnActivityMarkers): G[] {
    const list: ((cx: number, cy: number) => G[])[] = [];

    if (markers.loop === 'standard') {
        list.push((cx, cy) => [path('loop-arc', arc(cx, cy, 5, -30, 270), LINE), path('loop-head', `M ${n(cx + 3.4)} ${n(cy - 5)} L ${n(cx)} ${n(cy - 8)} L ${n(cx)} ${n(cy - 2)} Z`, INK)]);
    } else if (markers.loop === 'parallel') {
        list.push((cx, cy) => [-5, -1, 3].map((dx, i) => rect(`mi-${i}`, cx + dx, cy - 6, 2.4, 12, INK)));
    } else if (markers.loop === 'sequential') {
        list.push((cx, cy) => [-5, -1, 3].map((dy, i) => rect(`mi-${i}`, cx - 6, cy + dy, 12, 2.4, INK)));
    }

    if (markers.adHoc) list.push((cx, cy) => [path('adhoc', `M ${n(cx - 6)} ${n(cy + 1)} Q ${n(cx - 3)} ${n(cy - 5)} ${n(cx)} ${n(cy)} Q ${n(cx + 3)} ${n(cy + 5)} ${n(cx + 6)} ${n(cy - 1)}`, { ...LINE, strokeWidth: 2 })]);

    if (markers.compensation)
        list.push((cx, cy) => [
            path(
                'comp',
                poly(cx, cy, 1, [
                    [0, 0],
                    [6, -4.5],
                    [6, 4.5]
                ]) +
                    ' ' +
                    poly(cx, cy, 1, [
                        [-6, 0],
                        [0, -4.5],
                        [0, 4.5]
                    ]),
                LINE
            )
        ]);

    if (markers.collapsed)
        list.push((cx, cy) => [rect('plus-box', cx - 6.5, cy - 6.5, 13, 13, { ...LINE, fill: 'nodeFill' }), path('plus', `M ${n(cx - 3.5)} ${n(cy)} L ${n(cx + 3.5)} ${n(cy)} M ${n(cx)} ${n(cy - 3.5)} L ${n(cx)} ${n(cy + 3.5)}`, LINE)]);

    if (!list.length) return [];

    const gap = 5;
    const total = list.length * 13 + (list.length - 1) * gap;
    const cy = height - 12;

    return list.flatMap((draw, i) => draw(width / 2 - total / 2 + 6.5 + i * (13 + gap), cy).map((g) => ({ ...g, key: `m${i}-${g.key}` })));
}

// ---- gateways ----------------------------------------------------------------------------------------------------------

export interface BpmnGatewayArt {
    gateway: 'exclusive' | 'inclusive' | 'parallel' | 'complex' | 'eventBased';
    /** Event-based only: the entry choice draws a single ring. */
    instantiate?: boolean;
    eventGatewayType?: 'exclusive' | 'parallel';
}

export function bpmnGatewayGraphics(art: BpmnGatewayArt, size = 50): G[] {
    const c = size / 2;
    const graphics: G[] = [path('body', `M ${c} 1 L ${size - 1} ${c} L ${c} ${size - 1} L 1 ${c} Z`)];
    const cross = (key: string, r: number, paint: Paint = { ...LINE, strokeWidth: 3 }) => path(key, `M ${n(c - r)} ${n(c - r)} L ${n(c + r)} ${n(c + r)} M ${n(c + r)} ${n(c - r)} L ${n(c - r)} ${n(c + r)}`, paint);
    const plus = (key: string, r: number, paint: Paint = { ...LINE, strokeWidth: 3 }) => path(key, `M ${c} ${n(c - r)} L ${c} ${n(c + r)} M ${n(c - r)} ${c} L ${n(c + r)} ${c}`, paint);

    switch (art.gateway) {
        case 'exclusive':
            graphics.push(cross('mark', 8));
            break;

        case 'inclusive':
            graphics.push(circle('mark', c, c, 10, { ...LINE, strokeWidth: 3 }));
            break;

        case 'parallel':
            graphics.push(plus('mark', 10));
            break;

        case 'complex':
            graphics.push(plus('mark', 10, { ...LINE, strokeWidth: 2.4 }), cross('mark-x', 7, { ...LINE, strokeWidth: 2.4 }));
            break;

        case 'eventBased': {
            graphics.push(circle('ring', c, c, 14, { ...LINE, strokeWidth: 1.5 }));

            if (!art.instantiate) graphics.push(circle('ring-inner', c, c, 11, { ...LINE, strokeWidth: 1.5 }));

            if (art.instantiate && art.eventGatewayType === 'parallel') graphics.push(plus('mark', 8, { ...LINE, strokeWidth: 2.4 }));
            else graphics.push(path('pentagon', poly(c, c + 0.5, 8, PENTAGON), { ...LINE, strokeWidth: 1.5 }));

            break;
        }
    }

    return graphics;
}

// ---- data, groups and annotations ----------------------------------------------------------------------------------------

/** A data object: a page with a folded corner; collection draws three bars, input and output draw an arrow. */
export function bpmnDataGraphics(variant: 'object' | 'input' | 'output', collection: boolean): G[] {
    const graphics: G[] = [path('page', 'M 2 1 L 24 1 L 35 12 L 35 49 L 2 49 Z'), path('fold', 'M 24 1 L 24 12 L 35 12', { ...BODY, fill: 'none', strokeWidth: 1.5 })];

    if (variant !== 'object') {
        const arrow = 'M 6 8 L 13 8 L 13 5 L 19 10.5 L 13 16 L 13 13 L 6 13 Z';

        graphics.push(path('arrow', arrow, variant === 'output' ? INK : { ...LINE, strokeWidth: 1.4 }));
    }

    if (collection) graphics.push(...[-6, -1, 4].map((dx, i) => rect(`bar-${i}`, 18.5 + dx, 38, 2.4, 9, INK)));

    return graphics;
}

export function bpmnStoreGraphics(): G[] {
    return [
        path('body', 'M 2 10 L 2 40 C 2 46 13 49 25 49 C 37 49 48 46 48 40 L 48 10 C 48 4 37 1 25 1 C 13 1 2 4 2 10 Z'),
        path('top', 'M 2 10 C 2 16 13 19 25 19 C 37 19 48 16 48 10', { ...BODY, fill: 'none', strokeWidth: 1.5 }),
        path('mid', 'M 2 20 C 2 26 13 29 25 29 C 37 29 48 26 48 20', { ...BODY, fill: 'none', strokeWidth: 1.5 })
    ];
}

export function bpmnGroupGraphics(width: number, height: number): G[] {
    return [rect('frame', 1.5, 1.5, width - 3, height - 3, { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeDash: [10, 4, 2, 4] }, 10)];
}

export function bpmnAnnotationGraphics(width: number, height: number): G[] {
    return [rect('area', 0, 0, width, height, { fill: 'none', stroke: 'none' }), path('bracket', `M 14 1 L 2 1 L 2 ${height - 1} L 14 ${height - 1}`, { ...LINE, strokeWidth: 1.6 })];
}

export function bpmnParticipantGraphics(width: number, height: number): G[] {
    return [rect('pool', 1, 1, width - 2, height - 2, BODY), path('strip', `M 32 1 L 32 ${height - 1}`, { ...BODY, fill: 'none', strokeWidth: 1.5 })];
}

/** The body of a task, call activity or subprocess. */
export function bpmnActivityBody(width: number, height: number, style: { call?: boolean; event?: boolean; transaction?: boolean }): G[] {
    const body: Paint = style.call ? { ...BODY, strokeWidth: 4 } : style.event ? { ...BODY, strokeDash: [3, 3] } : BODY;
    const inset = style.call ? 2 : 1;
    const graphics: G[] = [rect('body', inset, inset, width - inset * 2, height - inset * 2, body, 10)];

    if (style.transaction) graphics.push(rect('inner', 5, 5, width - 10, height - 10, { ...BODY, fill: 'none', strokeWidth: 1.5 }, 7));

    return graphics;
}

export type BpmnPoint = DiagramPoint;
