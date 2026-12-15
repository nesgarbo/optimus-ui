export type LightRaysOrigin = 'top-left' | 'top-center' | 'top-right' | 'left' | 'right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

/**
 * Ray source and direction for an origin, in 0..1 coordinates with y pointing down.
 * The source sits 20% outside the box so rays enter already spread.
 */
export function raysAnchor(origin: LightRaysOrigin): { anchor: [number, number]; dir: [number, number] } {
    const o = 0.2;
    switch (origin) {
        case 'top-left':
            return { anchor: [0, -o], dir: [0, 1] };
        case 'top-right':
            return { anchor: [1, -o], dir: [0, 1] };
        case 'left':
            return { anchor: [-o, 0.5], dir: [1, 0] };
        case 'right':
            return { anchor: [1 + o, 0.5], dir: [-1, 0] };
        case 'bottom-left':
            return { anchor: [0, 1 + o], dir: [0, -1] };
        case 'bottom-center':
            return { anchor: [0.5, 1 + o], dir: [0, -1] };
        case 'bottom-right':
            return { anchor: [1, 1 + o], dir: [0, -1] };
        default:
            return { anchor: [0.5, -o], dir: [0, 1] };
    }
}
