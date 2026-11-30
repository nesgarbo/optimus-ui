import type { DiagramModel, DiagramPoint, DiagramReadonly, DiagramScene } from '@openng/optimus-ui/types/diagram';

export type Point = DiagramPoint;
export type Segment = { start: Point; end: Point };
export type OpticalObject = { id: string; kind: 'mirror'; start: Point; end: Point } | { id: string; kind: 'obstacle'; corners: Point[] } | { id: string; kind: 'checkpoint' | 'receiver'; center: Point; radius: number };
export type BeamResult = { outcome: 'solved' | 'missed' | 'escaped' | 'blocked' | 'limit'; segments: Segment[]; checkpoints: string[]; hit: string | null; reflections: number };
export const BENCH = { x: 0, y: 0, width: 800, height: 440 };
const EPS = 1e-7;
const subtract = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const cross = (a: Point, b: Point) => a.x * b.y - a.y * b.x;
const dot = (a: Point, b: Point) => a.x * b.x + a.y * b.y;
const advance = (a: Point, d: Point, t: number): Point => ({ x: a.x + d.x * t, y: a.y + d.y * t });

export function raySegment(origin: Point, direction: Point, start: Point, end: Point): number | null {
    const edge = subtract(end, start),
        denominator = cross(direction, edge);

    if (Math.abs(denominator) < EPS) return null;

    const offset = subtract(start, origin),
        t = cross(offset, edge) / denominator,
        u = cross(offset, direction) / denominator;

    return t > EPS && u >= -EPS && u <= 1 + EPS ? t : null;
}

export function reflect(direction: Point, start: Point, end: Point): Point {
    const edge = subtract(end, start),
        length = Math.hypot(edge.x, edge.y);

    if (length < EPS) return direction;

    const tangent = { x: edge.x / length, y: edge.y / length },
        projection = dot(direction, tangent);

    return { x: 2 * projection * tangent.x - direction.x, y: 2 * projection * tangent.y - direction.y };
}

function rayCircle(origin: Point, direction: Point, center: Point, radius: number): number | null {
    const offset = subtract(origin, center),
        b = dot(offset, direction),
        c = dot(offset, offset) - radius * radius,
        discriminant = b * b - c;

    if (discriminant < -EPS) return null;

    const near = -b - Math.sqrt(Math.max(0, discriminant)),
        far = -b + Math.sqrt(Math.max(0, discriminant));

    return near > EPS ? near : far > EPS ? far : null;
}

export function traceBeam(origin: Point, direction: Point, objects: readonly OpticalObject[], budget = 24): BeamResult {
    const segments: Segment[] = [],
        checkpoints: string[] = [],
        required = objects.filter((o) => o.kind === 'checkpoint').map((o) => o.id);
    let reflections = 0,
        start = origin;
    const length = Math.hypot(direction.x, direction.y);

    if (!Number.isFinite(length) || length < EPS || !Number.isInteger(budget) || budget < 1 || budget > 24) throw new Error('Use a finite direction and a segment budget from 1 to 24.');

    let ray = { x: direction.x / length, y: direction.y / length };
    const boundary = [
        { x: 0, y: 0 },
        { x: 800, y: 0 },
        { x: 800, y: 440 },
        { x: 0, y: 440 }
    ];

    for (let count = 0; count < budget; count++) {
        let distance = Infinity,
            hit: OpticalObject | null = null;

        for (let i = 0; i < 4; i++) {
            const t = raySegment(start, ray, boundary[i], boundary[(i + 1) % 4]);

            if (t !== null && t < distance) distance = t;
        }

        for (const object of objects) {
            const candidates =
                object.kind === 'mirror'
                    ? [raySegment(start, ray, object.start, object.end)]
                    : object.kind === 'obstacle'
                      ? object.corners.map((p, i) => raySegment(start, ray, p, object.corners[(i + 1) % object.corners.length]))
                      : object.kind === 'receiver'
                        ? [rayCircle(start, ray, object.center, object.radius)]
                        : [];

            for (const t of candidates)
                if (t !== null && t < distance - EPS) {
                    distance = t;
                    hit = object;
                }
        }

        if (!Number.isFinite(distance)) return { outcome: 'escaped', segments, checkpoints, hit: null, reflections };

        for (const gate of objects)
            if (gate.kind === 'checkpoint' && !checkpoints.includes(gate.id)) {
                const t = rayCircle(start, ray, gate.center, gate.radius);

                if (t !== null && t <= distance + EPS) checkpoints.push(gate.id);
            }

        const end = advance(start, ray, distance);

        segments.push({ start, end });
        if (!hit) return { outcome: 'escaped', segments, checkpoints, hit: null, reflections };

        if (hit.kind === 'obstacle') return { outcome: 'blocked', segments, checkpoints, hit: hit.id, reflections };

        if (hit.kind === 'receiver') return { outcome: required.every((id) => checkpoints.includes(id)) ? 'solved' : 'missed', segments, checkpoints, hit: hit.id, reflections };

        if (hit.kind !== 'mirror') throw new Error('Unexpected optical surface.');

        ray = reflect(ray, hit.start, hit.end);
        reflections++;

        start = advance(end, ray, EPS * 10);
    }

    return { outcome: 'limit', segments, checkpoints, hit: null, reflections };
}

export function sceneOptics(scene: DiagramReadonly<DiagramScene>, model: DiagramReadonly<DiagramModel>): { emitter: Point; objects: OpticalObject[] } {
    let emitter: Point = { x: 100, y: 320 };
    const objects: OpticalObject[] = [];

    for (const node of scene.nodes) {
        const record = model.nodes.find((n) => n.id === node.id);

        if (!record || node.hidden) continue;

        const b = node.localBounds,
            m = node.transform;
        const world = (x: number, y: number): Point => ({ x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f });
        const center = world(b.x + b.width / 2, b.y + b.height / 2);

        switch (record.type) {
            case 'emitter':
                emitter = center;
                break;
            case 'mirror':
                objects.push({ id: node.id, kind: 'mirror', start: world(b.x + 10, b.y + b.height / 2), end: world(b.x + b.width - 10, b.y + b.height / 2) });
                break;
            case 'checkpoint':
            case 'receiver':
                objects.push({ id: node.id, kind: record.type, center, radius: Math.min(b.width, b.height) / 2 - 6 });
                break;
            case 'obstacle':
                objects.push({ id: node.id, kind: 'obstacle', corners: [world(b.x, b.y), world(b.x + b.width, b.y), world(b.x + b.width, b.y + b.height), world(b.x, b.y + b.height)] });
                break;
        }
    }

    return { emitter, objects };
}

export function beamPath(segments: readonly Segment[]): string {
    return segments.map((s) => `M ${s.start.x} ${s.start.y} L ${s.end.x} ${s.end.y}`).join(' ');
}
