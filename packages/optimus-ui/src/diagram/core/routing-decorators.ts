/**
 * Endpoint decorator geometry: markers drawn at the start or end of a connector path.
 *
 * @module diagram/core/routing-decorators
 */
import type { DiagramDecorator, DiagramPoint } from '@openng/optimus-ui/types/diagram';
import type { DiagramDecoratorGeometry, DiagramPath } from '@openng/optimus-ui/types/diagram';
import { diagramPathEndTangent, diagramPathEndpoints } from './routing-path';

/** Cardinalities a crow-foot accepts. */
export const DIAGRAM_CARDINALITIES = ['0..1', '1..1', '0..many', '1..many'] as const;

const CIRCLE_SEGMENTS = 16;

/** Whether the decorator is valid: the size is a positive number and only crow-foot carries a (valid) cardinality. */
export function isValidDiagramDecorator(decorator: DiagramDecorator): boolean {
    if (!Number.isFinite(decorator.size) || decorator.size < 0.01) return false;
    if (decorator.kind === 'crow-foot') return (DIAGRAM_CARDINALITIES as readonly string[]).includes(decorator.cardinality ?? '');
    return decorator.cardinality === undefined;
}

/**
 * The geometry of a decorator at an endpoint.
 *
 * @param tip The endpoint the marker touches.
 * @param direction Unit vector along the connector, pointing away from the endpoint, into the path.
 *
 * Closed shapes repeat their first point. `styles[i].fill` is how `shapes[i]` is filled: `solid` with the connector
 * color, `surface` with the theme surface (hollow markers), `none` for strokes only.
 */
export function diagramDecoratorGeometry(decorator: DiagramDecorator, tip: DiagramPoint, direction: DiagramPoint): DiagramDecoratorGeometry {
    const size = decorator.size;
    const d = direction;
    const n = { x: -d.y, y: d.x };
    const at = (along: number, across = 0): DiagramPoint => ({ x: tip.x + d.x * along + n.x * across, y: tip.y + d.y * along + n.y * across });
    const shapes: DiagramPoint[][] = [];
    const styles: DiagramDecoratorGeometry['styles'] = [];
    const add = (points: DiagramPoint[], fill: 'solid' | 'none' | 'surface') => {
        shapes.push(points);
        styles.push({ fill });
    };
    const triangle = () => [at(0), at(size, size * 0.4), at(size, -size * 0.4), at(0)];
    const diamond = () => [at(0), at(size * 0.8, size * 0.45), at(size * 1.6), at(size * 0.8, -size * 0.45), at(0)];
    const circle = () => {
        const r = size * 0.45;
        const pts: DiagramPoint[] = [];
        for (let i = 0; i <= CIRCLE_SEGMENTS; i++) {
            const a = ((i % CIRCLE_SEGMENTS) / CIRCLE_SEGMENTS) * Math.PI * 2;
            pts.push(at(r + Math.cos(a) * r, Math.sin(a) * r));
        }
        return pts;
    };
    switch (decorator.kind) {
        case 'arrow':
            add(triangle(), 'solid');
            break;
        case 'diamond':
            add(diamond(), 'solid');
            break;
        case 'circle':
            add(circle(), 'solid');
            break;
        case 'open-arrow':
            add([at(size, size * 0.4), at(0), at(size, -size * 0.4)], 'none');
            break;
        case 'open-diamond':
            add(diamond(), 'none');
            break;
        case 'open-circle':
            add(circle(), 'none');
            break;
        case 'slash':
            add([at(size * 0.25, size * 0.5), at(size * 0.75, -size * 0.5)], 'none');
            break;
        case 'hollow-triangle':
            add(triangle(), 'surface');
            break;
        case 'hollow-diamond':
            add(diamond(), 'surface');
            break;
        case 'crow-foot': {
            const card = decorator.cardinality ?? '1..many';
            const [min, max] = card.split('..');
            const apex = size * 0.6;
            if (max === 'many') {
                add([at(apex), at(0, size * 0.45)], 'none');
                add([at(apex), at(0)], 'none');
                add([at(apex), at(0, -size * 0.45)], 'none');
            } else {
                add([at(size * 0.2, size * 0.45), at(size * 0.2, -size * 0.45)], 'none');
            }
            // The minimum sits farther from the entity than the maximum.
            if (min === '0') {
                const r = size * 0.18;
                const cx = size * 0.9;
                const pts: DiagramPoint[] = [];
                for (let i = 0; i <= CIRCLE_SEGMENTS; i++) {
                    const a = ((i % CIRCLE_SEGMENTS) / CIRCLE_SEGMENTS) * Math.PI * 2;
                    pts.push(at(cx + Math.cos(a) * r, Math.sin(a) * r));
                }
                add(pts, 'surface');
            } else add([at(size * 0.9, size * 0.45), at(size * 0.9, -size * 0.45)], 'none');
            break;
        }
    }
    return { shapes, styles };
}

/**
 * Decorator geometry at both ends of a path, oriented to the end tangents. The start marker points back along the path
 * start, the end marker along the path end.
 */
export function diagramPathDecorators(path: Pick<DiagramPath, 'segments'>, source?: DiagramDecorator, target?: DiagramDecorator): DiagramDecoratorGeometry {
    const ends = diagramPathEndpoints(path);
    const out: DiagramDecoratorGeometry = { shapes: [], styles: [] };
    if (!ends) return out;
    const push = (g: DiagramDecoratorGeometry) => {
        out.shapes.push(...g.shapes);
        out.styles.push(...g.styles);
    };
    if (source && isValidDiagramDecorator(source)) push(diagramDecoratorGeometry(source, ends.start, diagramPathEndTangent(path, 'start')));
    if (target && isValidDiagramDecorator(target)) {
        const t = diagramPathEndTangent(path, 'end');
        push(diagramDecoratorGeometry(target, ends.end, { x: -t.x, y: -t.y }));
    }
    return out;
}
