import { createDiagramSymbolNode } from '@openng/optimus-ui/diagram';
import type { DiagramEditConstraints, DiagramModel, DiagramSymbolDefinition } from '@openng/optimus-ui/types/diagram';

export const AIRCRAFT_BOUNDS = { x: -220, y: 0, width: 2300, height: 560 };
export const AIRCRAFT_VIEWBOX = `${AIRCRAFT_BOUNDS.x} ${AIRCRAFT_BOUNDS.y} ${AIRCRAFT_BOUNDS.width} ${AIRCRAFT_BOUNDS.height}`;
export const AIRCRAFT_BODY = 'M-190 280C-190 156 50 75 340 75H1740C1933 75 2050 115 2050 280C2050 445 1933 485 1740 485H340C50 485 -190 404 -190 280Z';
export const AIRCRAFT_COCKPIT = 'M-91 262C-70 221 -21 190 44 170L68 197C17 214 -19 238 -33 265ZM-91 298C-70 339 -21 370 44 390L68 363C17 346 -19 322 -33 295Z';
export const SERVICE_AREAS = [
    { id: 'forward-port', x: 200, y: 106, width: 34, height: 124 },
    { id: 'forward-starboard', x: 200, y: 331, width: 34, height: 124 },
    { id: 'aft-port', x: 1655, y: 106, width: 55, height: 124 },
    { id: 'aft-starboard', x: 1655, y: 331, width: 55, height: 124 }
] as const;

export type Cabin = 'forward' | 'main';
export type Preference = 'any' | 'window' | 'aisle' | 'extra';
export interface Seat {
    id: string;
    row: number;
    letter: string;
    cabin: Cabin;
    side: 'left' | 'right';
    position: 'window' | 'middle' | 'aisle';
    extra: boolean;
    available: boolean;
    fee: number;
    x: number;
    y: number;
}
export const PASSENGERS = [
    { id: 'mira', name: 'Mira Vale', initials: 'MV' },
    { id: 'owen', name: 'Owen Park', initials: 'OP' },
    { id: 'lina', name: 'Lina Reed', initials: 'LR' },
    { id: 'noah', name: 'Noah Finch', initials: 'NF' }
];
export const CABINS = [
    { value: 'forward', label: 'Forward · rows 1–8', first: 1, last: 8 },
    { value: 'main', label: 'Main · rows 9–20', first: 9, last: 20 }
] as const;
export const PREFERENCES = [
    { value: 'any', label: 'Any seat' },
    { value: 'window', label: 'Window' },
    { value: 'aisle', label: 'Aisle' },
    { value: 'extra', label: 'Extra space' }
];
const unavailable = new Set(['1B', '2D', '3F', '4B', '4E', '6C', '8A', '9D', '11B', '12E', '15F', '16A', '18C', '20B']);

export const ROW_NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1);
export const SEATS: Seat[] = ROW_NUMBERS.flatMap((row) =>
    ['A', 'B', 'C', 'D', 'E', 'F'].map((letter, column) => {
        const cabin: Cabin = row <= 8 ? 'forward' : 'main';
        const position = column === 0 || column === 5 ? 'window' : column === 2 || column === 3 ? 'aisle' : 'middle';
        const extra = row === 1 || row === 9;

        return {
            id: row + letter,
            row,
            letter,
            cabin,
            side: column < 3 ? 'left' : 'right',
            position,
            extra,
            available: !unavailable.has(row + letter),
            fee: (cabin === 'forward' ? 1000 : 0) + (position === 'window' ? 500 : position === 'aisle' ? 300 : 0) + (extra ? 1800 : 0),
            x: 250 + (row - 1) * 64 + (row >= 9 ? 120 : 0),
            y: 96 + column * 52 + (column >= 3 ? 60 : 0)
        };
    })
);
export const SEAT_SYMBOL: DiagramSymbolDefinition = {
    id: 'cabin.passenger-seat',
    name: 'Passenger seat',
    description: 'Original top-down passenger seat facing the aircraft nose.',
    category: 'Aircraft Cabin',
    width: 50,
    height: 44,
    boundary: 'rectangle',
    ports: [],
    graphics: [
        { key: 'cushion', kind: 'rect', x: 5, y: 6, width: 34, height: 32, rx: 6, fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 1.5 },
        { key: 'backrest', kind: 'rect', x: 38, y: 5, width: 8, height: 34, rx: 3, fill: 'nodeFill', stroke: 'currentColor', strokeWidth: 1.5 },
        { key: 'armrests', kind: 'path', d: 'M9 3H35M9 41H35', fill: 'none', stroke: 'currentColor', strokeWidth: 3 }
    ]
};

export function cabinDocument(): DiagramModel {
    return {
        schemaVersion: 1,
        id: 'aster-cabin',
        pages: [{ id: 'cabin', name: 'Aster 120 · fictional cabin' }],
        layers: [
            { id: 'aircraft-layer', pageId: 'cabin', name: 'Fixed aircraft', locked: true },
            { id: 'seats', pageId: 'cabin', name: 'Fixed passenger seats' }
        ],
        nodes: [
            { id: 'aircraft', type: 'cabin-aircraft', pageId: 'cabin', layerId: 'aircraft-layer', frame: true, bounds: AIRCRAFT_BOUNDS, rotation: 0, ports: [], labels: [] },
            ...SEATS.map((seat) => ({
                ...createDiagramSymbolNode(SEAT_SYMBOL, { id: seat.id, pageId: 'cabin', layerId: 'seats', bounds: { x: seat.x, y: seat.y, width: 50, height: 44 }, data: { title: seat.id, cabin: seat.cabin, row: seat.row } }),
                type: 'cabin-seat'
            }))
        ],
        connectors: []
    };
}

export const CABIN_POLICY: DiagramEditConstraints = { move: false, resize: false, rotate: false, delete: false, duplicate: false, connect: false, ports: false, labels: false, content: false };
