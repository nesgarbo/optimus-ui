import { createDiagramScene } from '@openng/optimus-ui/diagram';
import type { DiagramEditConstraints, DiagramModel, DiagramPoint } from '@openng/optimus-ui/types/diagram';

export type RecordingId = 'knee' | 'ankle';
export type JointId = 'knee' | 'ankle';
export type Pose = Record<string, DiagramPoint>;
export const RECORDINGS = [
    { value: 'knee' as RecordingId, label: 'Seated knee extension' },
    { value: 'ankle' as RecordingId, label: 'Ankle sweep' }
];
export const JOINTS = [
    { value: 'knee' as JointId, label: 'Knee', ends: ['hip', 'ankle'] },
    { value: 'ankle' as JointId, label: 'Ankle', ends: ['knee', 'toe'] }
];
export const LAST_FRAME = 15;
export const FRAME_MS = 300;

const EXTEND = [90, 88, 84, 79, 72, 64, 55, 46, 37, 29, 22, 17, 13, 11, 10, 10];
const SWEEP = [12, 10, 6, 2, -4, -10, -16, -22, -26, -22, -16, -10, -4, 2, 8, 12];

export const LIMBS = [
    { id: 'thigh', a: 'hip', b: 'knee', width: 72, pad: 28 },
    { id: 'shin', a: 'knee', b: 'ankle', width: 70, pad: 30 },
    { id: 'foot', a: 'ankle', b: 'toe', width: 56, pad: 25 }
];
const end = (p: DiagramPoint, length: number, degrees: number): DiagramPoint => ({ x: p.x + length * Math.cos((degrees * Math.PI) / 180), y: p.y + length * Math.sin((degrees * Math.PI) / 180) });

export function keyframe(recording: RecordingId, index: number): Pose {
    const i = Math.max(0, Math.min(LAST_FRAME, Math.round(index))),
        hip = { x: 150, y: 155 },
        knee = { x: 330, y: 155 },
        direction = recording === 'knee' ? EXTEND[i] : 90,
        ankle = end(knee, 180, direction),
        toe = end(ankle, 78, recording === 'knee' ? direction - 90 : SWEEP[i]);

    return { hip, knee, ankle, toe };
}

export function poseAt(recording: RecordingId, frame: number): Pose {
    const value = Number.isFinite(frame) ? Math.max(0, Math.min(LAST_FRAME, frame)) : 0,
        low = Math.floor(value),
        high = Math.ceil(value),
        a = keyframe(recording, low),
        b = keyframe(recording, high),
        fraction = value - low;

    return Object.fromEntries(Object.keys(a).map((k) => [k, { x: a[k].x + (b[k].x - a[k].x) * fraction, y: a[k].y + (b[k].y - a[k].y) * fraction }]));
}

export function angle(a: DiagramPoint, joint: DiagramPoint, b: DiagramPoint): number | null {
    const x = { x: a.x - joint.x, y: a.y - joint.y },
        y = { x: b.x - joint.x, y: b.y - joint.y },
        product = Math.hypot(x.x, x.y) * Math.hypot(y.x, y.y);

    if (!Number.isFinite(product) || product < 1e-8) return null;

    return (Math.acos(Math.max(-1, Math.min(1, (x.x * y.x + x.y * y.y) / product))) * 180) / Math.PI;
}

export function jointAngle(pose: Pose, id: JointId): number | null {
    const definition = JOINTS.find((j) => j.value === id)!;

    return angle(pose[definition.ends[0]], pose[id], pose[definition.ends[1]]);
}

export function contour(part: string, length: number, height: number) {
    const y = height / 2;

    if (part === 'thigh')
        return {
            outline: `M -18 ${y - 27} C 24 ${y - 34} ${length * 0.53} ${y - 31} ${length - 12} ${y - 24} C ${length + 14} ${y - 22} ${length + 25} ${y - 10} ${length + 23} ${y + 4} C ${length + 21} ${y + 21} ${length + 6} ${y + 27} ${length - 17} ${y + 25} C ${length * 0.52} ${y + 27} 24 ${y + 29} -18 ${y + 25} Z`,
            detail: `M 8 ${y - 27} L 8 ${y + 25} M 26 ${y + 12} C ${length * 0.45} ${y + 17} ${length * 0.66} ${y + 13} ${length - 34} ${y + 12}`
        };

    if (part === 'shin')
        return {
            outline: `M -12 ${y - 22} C 10 ${y - 29} 40 ${y - 31} 68 ${y - 22} C 104 ${y - 11} ${length - 28} ${y - 10} ${length + 3} ${y - 9} Q ${length + 15} ${y} ${length + 3} ${y + 11} C ${length - 30} ${y + 10} 115 ${y + 16} 81 ${y + 23} C 43 ${y + 32} 8 ${y + 27} -12 ${y + 20} Q -26 ${y} -12 ${y - 22} Z`,
            detail: `M 24 ${y - 13} C 75 ${y - 8} 118 ${y - 4} ${length - 14} ${y - 4}`
        };

    return {
        outline: `M -18 ${y - 5} Q -19 ${y - 19} -6 ${y - 24} Q 7 ${y - 26} 13 ${y - 13} C 24 ${y - 7} 43 ${y - 5} ${length - 8} ${y - 3} Q ${length + 15} ${y - 2} ${length + 18} ${y + 9} Q ${length + 19} ${y + 17} ${length + 9} ${y + 18} L -9 ${y + 18} Q -22 ${y + 17} -20 ${y + 6} Z`,
        detail: `M -17 ${y + 10} Q 28 ${y + 15} ${length + 15} ${y + 11} M 15 ${y - 11} Q 23 ${y - 1} 30 ${y + 1}`
    };
}

export const FIXED: DiagramEditConstraints = { move: false, resize: false, rotate: false, delete: false, duplicate: false, connect: false, ports: false, labels: false, content: false, structure: false };

export function poseDocument(recording: RecordingId, frame: number): DiagramModel {
    const p = poseAt(recording, frame),
        base = { pageId: 'motion', layerId: 'body', rotation: 0, ports: [], labels: [] };

    return {
        schemaVersion: 1,
        id: 'movement-lab',
        pages: [{ id: 'motion', name: 'Synthetic lower-limb study' }],
        layers: [
            { id: 'support', pageId: 'motion', name: 'Seat and platform', locked: true },
            { id: 'body', pageId: 'motion', name: 'Articulated contours', locked: true },
            { id: 'joints', pageId: 'motion', name: 'Joint markers' }
        ],
        nodes: [
            { ...base, id: 'framing', type: 'motion-frame', frame: true, bounds: { x: 85, y: 65, width: 490, height: 335 } },
            {
                ...base,
                layerId: 'support',
                id: 'support-seat',
                type: 'motion-support',
                bounds: { x: 98, y: 184, width: 205, height: 193 },
                data: { outline: 'M 0 0 H 198 Q 204 0 204 6 V 11 Q 204 17 198 17 H 0 Z M 16 17 V 192 H 26 V 17 M 180 17 V 192 H 190 V 17', detail: 'M 20 185 H 186 M 0 6 H 198' }
            },
            { ...base, layerId: 'support', id: 'support-platform', type: 'motion-support', bounds: { x: 257, y: 377, width: 310, height: 8 }, data: { outline: 'M 0 0 H 310 V 7 H 0 Z', detail: '' } },
            ...LIMBS.map((l) => {
                const a = p[l.a],
                    b = p[l.b],
                    length = Math.hypot(b.x - a.x, b.y - a.y);

                return {
                    ...base,
                    id: 'limb-' + l.id,
                    type: 'motion-contour',
                    bounds: { x: (a.x + b.x - length - 2 * l.pad) / 2, y: (a.y + b.y - l.width) / 2, width: length + 2 * l.pad, height: l.width },
                    rotation: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
                    data: { part: l.id, pad: l.pad, ...contour(l.id, length, l.width) }
                };
            }),
            ...JOINTS.map((j) => ({ ...base, layerId: 'joints', id: 'joint-' + j.value, type: 'motion-joint', bounds: { x: p[j.value].x - 10, y: p[j.value].y - 10, width: 20, height: 20 }, data: { joint: j.value } }))
        ],
        connectors: []
    };
}

export function referenceGeometry(recording: RecordingId, frame: number) {
    const result = createDiagramScene(poseDocument(recording, frame), 'motion');

    if (result.ok === false) return [];

    return result.value.nodes
        .filter((n) => n.id.startsWith('limb-'))
        .map((n) => {
            const pad = LIMBS.find((l) => n.id === 'limb-' + l.id)!.pad;

            return {
                id: n.id,
                width: n.localBounds.width,
                height: n.localBounds.height,
                pad,
                outline: contour(n.id.slice(5), n.localBounds.width - 2 * pad, n.localBounds.height).outline,
                matrix: 'matrix(' + [n.transform.a, n.transform.b, n.transform.c, n.transform.d, n.transform.e, n.transform.f].join(' ') + ')'
            };
        });
}
