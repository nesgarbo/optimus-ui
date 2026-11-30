import type { DiagramConnectionOptions, DiagramEditConstraints, DiagramModel, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

export type SignalType = 'audio' | 'pitch' | 'modulation';
export interface Socket {
    id: string;
    name: string;
    type: SignalType;
    direction: 'input' | 'output';
}
export const MODULES = [
    { id: 'sequence', name: 'Step sequencer', short: 'SEQ', role: 'Eight notes. One repeating phrase.', x: 0, y: 0 },
    { id: 'osc-a', name: 'Oscillator A', short: 'OSC A', role: 'The fundamental voice.', x: 300, y: 0 },
    { id: 'mixer', name: 'Mixer', short: 'MIX', role: 'Blend the two voices.', x: 600, y: 0 },
    { id: 'filter', name: 'Low-pass filter', short: 'VCF', role: 'Shape the brightness.', x: 900, y: 0 },
    { id: 'lfo', name: 'Slow oscillator', short: 'LFO', role: 'Move the filter over time.', x: 0, y: 310 },
    { id: 'osc-b', name: 'Oscillator B', short: 'OSC B', role: 'Add an interval and texture.', x: 300, y: 310 },
    { id: 'output', name: 'Output', short: 'OUT', role: 'Listen to the finished patch.', x: 600, y: 310 },
    { id: 'echo', name: 'Echo', short: 'DLY', role: 'Let each note leave a trail.', x: 900, y: 310 }
] as const;
export const SOCKETS: Record<string, readonly Socket[]> = {
    sequence: [{ id: 'pitch', name: 'Notes', type: 'pitch', direction: 'output' }],
    'osc-a': [
        { id: 'pitch', name: 'Notes', type: 'pitch', direction: 'input' },
        { id: 'audio', name: 'Voice A', type: 'audio', direction: 'output' }
    ],
    'osc-b': [
        { id: 'pitch', name: 'Notes', type: 'pitch', direction: 'input' },
        { id: 'audio', name: 'Voice B', type: 'audio', direction: 'output' }
    ],
    mixer: [
        { id: 'a', name: 'Voice A', type: 'audio', direction: 'input' },
        { id: 'b', name: 'Voice B', type: 'audio', direction: 'input' },
        { id: 'audio', name: 'Mix', type: 'audio', direction: 'output' }
    ],
    filter: [
        { id: 'audio-in', name: 'Sound', type: 'audio', direction: 'input' },
        { id: 'cv', name: 'Movement', type: 'modulation', direction: 'input' },
        { id: 'audio', name: 'Filtered', type: 'audio', direction: 'output' }
    ],
    lfo: [{ id: 'cv', name: 'Movement', type: 'modulation', direction: 'output' }],
    echo: [
        { id: 'audio-in', name: 'Sound', type: 'audio', direction: 'input' },
        { id: 'audio', name: 'Echoed', type: 'audio', direction: 'output' }
    ],
    output: [{ id: 'audio-in', name: 'Sound', type: 'audio', direction: 'input' }]
};
export const PRESETS = [
    { label: 'Glass arpeggio', value: 'glass', note: 'A clear, rising phrase with a soft echo.' },
    { label: 'Night pulse', value: 'pulse', note: 'A lower pulse with a moving filter.' },
    { label: 'Open fifths', value: 'fifths', note: 'Two voices, a fifth apart, in a spacious pattern.' }
];
export const WAVES = ['sine', 'triangle', 'sawtooth', 'square'];
export const NOTES = Array.from({ length: 25 }, (_, i) => ({ label: noteName(i + 48), value: i + 48 }));

export function noteName(midi: number): string {
    return midi === 0 ? 'Rest' : ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][midi % 12] + (Math.floor(midi / 12) - 1);
}

export function frequency(midi: number): number {
    return 440 * 2 ** ((midi - 69) / 12);
}

export const signalConnections: DiagramConnectionOptions = { allowCycles: false, allowSelfLoops: false, allowDangling: false };
export const signalPolicy: ReadonlyMap<string, DiagramEditConstraints> = new Map(
    MODULES.map((m) => [m.id, { resize: false, rotate: false, delete: false, duplicate: false, labels: false, ports: false, content: true, move: true, connect: true, reconnect: true }])
);

export function signalDocument(preset = 'glass'): DiagramModel {
    const pulse = preset === 'pulse',
        fifths = preset === 'fifths';
    const data: Record<string, Record<string, string | number | number[]>> = {
        sequence: { tempo: pulse ? 112 : fifths ? 84 : 96, notes: pulse ? [48, 0, 48, 55, 48, 0, 58, 55] : fifths ? [48, 55, 60, 0, 58, 55, 53, 0] : [60, 64, 67, 72, 67, 64, 62, 67] },
        'osc-a': { wave: pulse ? 'square' : fifths ? 'sawtooth' : 'sine', interval: 0, detune: 0 },
        'osc-b': { wave: fifths ? 'triangle' : 'sine', interval: fifths ? 7 : 12, detune: 6 },
        mixer: { blend: pulse ? 18 : 32 },
        filter: { cutoff: pulse ? 650 : fifths ? 1300 : 2400, resonance: 1.2 },
        lfo: { rate: pulse ? 1.4 : 0.35, depth: pulse ? 65 : 22 },
        echo: { time: 280, wet: fifths ? 35 : 24, feedback: 28 },
        output: { volume: 32 }
    };
    const links = [
        ['sequence', 'pitch', 'osc-a', 'pitch'],
        ['sequence', 'pitch', 'osc-b', 'pitch'],
        ['osc-a', 'audio', 'mixer', 'a'],
        ['osc-b', 'audio', 'mixer', 'b'],
        ['mixer', 'audio', 'filter', 'audio-in'],
        ['lfo', 'cv', 'filter', 'cv'],
        ['filter', 'audio', 'echo', 'audio-in'],
        ['echo', 'audio', 'output', 'audio-in']
    ];

    return {
        schemaVersion: 1,
        id: 'signal-studio',
        pages: [{ id: 'studio', name: 'Signal Studio' }],
        layers: [{ id: 'modules', pageId: 'studio', name: 'Instrument' }],
        nodes: MODULES.map((m) => ({
            id: m.id,
            type: 'signal-module',
            pageId: 'studio',
            layerId: 'modules',
            bounds: { x: m.x, y: m.y, width: 232, height: 234 },
            rotation: 0,
            labels: [],
            ports: SOCKETS[m.id].map((s) => {
                const siblings = SOCKETS[m.id].filter((p) => p.direction === s.direction);

                return {
                    id: m.id + '-' + s.id,
                    mode: 'dynamic' as const,
                    position: { x: s.direction === 'input' ? 0 : 1, y: (siblings.indexOf(s) + 1) / (siblings.length + 1) },
                    direction: s.direction,
                    connectionType: s.type,
                    ...(s.direction === 'input' ? { capacity: 1 } : {}),
                    data: { title: m.name + ': ' + s.name }
                };
            }),
            data: data[m.id]
        })),
        connectors: links.map(([from, out, to, input], i) => ({
            id: 'cable-' + i,
            type: 'bezier',
            pageId: 'studio',
            layerId: 'modules',
            source: { kind: 'node', nodeId: from, portId: from + '-' + out },
            target: { kind: 'node', nodeId: to, portId: to + '-' + input },
            waypoints: [],
            labels: []
        }))
    };
}

export interface PatchLink {
    from: string;
    out: string;
    to: string;
    input: string;
    type: SignalType;
}
export interface PatchPlan {
    links: PatchLink[];
    data: Record<string, Record<string, unknown>>;
    diagnostics: string[];
    outputConnected: boolean;
}

export function patchPlan(doc: DiagramReadonly<DiagramModel>): PatchPlan {
    const diagnostics: string[] = [],
        links: PatchLink[] = [],
        used = new Set<string>();
    const data = Object.fromEntries(doc.nodes.filter((n) => MODULES.some((m) => m.id === n.id)).map((n) => [n.id, n.data ?? {}]));

    for (const cable of doc.connectors) {
        const a = cable.source,
            b = cable.target;

        if (a.kind !== 'node' || b.kind !== 'node' || !a.nodeId || !b.nodeId) {
            diagnostics.push('Both cable ends need a socket.');
            continue;
        }

        const source = SOCKETS[a.nodeId]?.find((p) => a.nodeId + '-' + p.id === a.portId && p.direction === 'output');
        const target = SOCKETS[b.nodeId]?.find((p) => b.nodeId + '-' + p.id === b.portId && p.direction === 'input');
        const key = b.nodeId + ':' + b.portId;

        if (!source || !target || source.type !== target.type || a.nodeId === b.nodeId) {
            diagnostics.push('Cable types must match: sound, notes or movement.');
            continue;
        }

        if (used.has(key)) {
            diagnostics.push('Each input accepts one cable.');
            continue;
        }

        used.add(key);
        links.push({ from: a.nodeId, out: source.id, to: b.nodeId, input: target.id, type: source.type });
    }

    const visits = new Set<string>(),
        active = new Set<string>();

    const visit = (id: string): boolean => {
        if (active.has(id)) return false;

        if (visits.has(id)) return true;

        active.add(id);
        for (const l of links.filter((l) => l.from === id)) if (!visit(l.to)) return false;
        active.delete(id);
        visits.add(id);

        return true;
    };

    if (MODULES.some((m) => !visit(m.id))) diagnostics.push('Feedback cables are blocked. Use the Echo feedback control.');

    const audible = (id: string, seen = new Set<string>()): boolean => {
        if (seen.has(id)) return false;

        seen.add(id);

        return id.startsWith('osc-') || links.filter((l) => l.to === id && l.type === 'audio').some((l) => audible(l.from, new Set(seen)));
    };

    return { links, data, diagnostics, outputConnected: !diagnostics.length && audible('output') };
}

export function numberParam(plan: PatchPlan, id: string, key: string, fallback: number, min: number, max: number): number {
    const value = plan.data[id]?.[key];

    return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

export function sequenceNotes(plan: PatchPlan): number[] {
    const notes = plan.data['sequence']?.['notes'];

    return Array.from({ length: 8 }, (_, i) => (Array.isArray(notes) && Number.isInteger(notes[i]) && (notes[i] === 0 || (notes[i] >= 48 && notes[i] <= 84)) ? (notes[i] as number) : 60));
}
