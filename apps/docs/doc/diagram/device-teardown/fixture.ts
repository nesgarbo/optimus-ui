import type { DiagramBounds } from '@openng/optimus-ui/types/diagram';

export type PartId = 'rear' | 'cell' | 'rail' | 'board' | 'sensor' | 'jack' | 'gasket' | 'display' | 'window' | 'front';
export interface DevicePart {
    id: PartId;
    name: string;
    short: string;
    role: string;
    assembled: DiagramBounds;
    exploded: DiagramBounds;
    housing?: true;
}
const bounds = (x: number, y: number, width: number, height: number): DiagramBounds => ({ x, y, width, height });
const assembled = (x: number, y: number, width: number, height: number): DiagramBounds => bounds(340 + (x - 430) * 2, 60 + (y - 185) * 2, width * 2, height * 2);

export const PARTS: readonly DevicePart[] = [
    { id: 'rear', name: 'Rear cover', short: 'Rear cover', role: 'Closes the back of the tablet enclosure and supports its mounting points.', assembled: assembled(430, 185, 175, 250), exploded: bounds(70, 65, 175, 250), housing: true },
    { id: 'cell', name: 'Battery pack', short: 'Battery pack', role: 'Illustrative local power source. No battery capacity or charging behavior is modeled.', assembled: assembled(448, 283, 140, 105), exploded: bounds(65, 403, 140, 105) },
    { id: 'rail', name: 'Chassis support rail', short: 'Mounting rail', role: 'Keeps the board and power source located inside the enclosure.', assembled: assembled(432, 332, 170, 46), exploded: bounds(285, 60, 170, 46) },
    {
        id: 'board',
        name: 'Logic board',
        short: 'Logic board',
        role: 'Carries the sample module connections, display interface and power connector. Traces are original illustrative geometry.',
        assembled: assembled(430, 205, 175, 165),
        exploded: bounds(295, 175, 175, 165)
    },
    {
        id: 'sensor',
        name: 'Front camera module',
        short: 'Camera module',
        role: 'The lens and module sit behind the small camera opening in the bezel. This illustration has no camera access or live image feed.',
        assembled: assembled(512.5, 190.5, 10, 10),
        exploded: bounds(300, 440, 72, 72)
    },
    { id: 'jack', name: 'USB-C power connector', short: 'Power connector', role: 'Illustrates the enclosure’s external power opening; it connects to no hardware.', assembled: assembled(500, 403, 35, 23), exploded: bounds(440, 440, 60, 40) },
    {
        id: 'gasket',
        name: 'Display adhesive seal',
        short: 'Adhesive seal',
        role: 'Separates the front bezel from the rear cover. Its outline is illustrative, not a sealing or protection rating.',
        assembled: assembled(430, 185, 175, 250),
        exploded: bounds(535, 65, 175, 250)
    },
    {
        id: 'display',
        name: 'Touchscreen display',
        short: 'Touchscreen display',
        role: 'Shows the tablet’s fictional Workspace home screen. The sketchbook, notes and app symbols are illustrative, not interactive applications.',
        assembled: assembled(442, 202, 151, 214),
        exploded: bounds(535, 360, 151, 214)
    },
    { id: 'window', name: 'Cover glass', short: 'Cover glass', role: 'Frames and protects the touchscreen with a precise clear-glass outline.', assembled: assembled(442, 202, 151, 214), exploded: bounds(750, 360, 151, 214) },
    {
        id: 'front',
        name: 'Front bezel',
        short: 'Front bezel',
        role: 'A slim frame surrounds the touchscreen and front camera. Hide it to inspect the display stack and internal components.',
        assembled: assembled(430, 185, 175, 250),
        exploded: bounds(750, 65, 175, 250),
        housing: true
    }
];
export const partById = (id: unknown): DevicePart | undefined => PARTS.find((p) => p.id === id);
