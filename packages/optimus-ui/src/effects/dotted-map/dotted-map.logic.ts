import { isLand } from '@openng/optimus-ui/effects/globe';

/** Most connection lines the GPU shader draws. Each one costs one uniform slot. */
export const MAX_ROUTES = 32;

/** RGBA, each channel 0..1, not premultiplied. */
export type Rgba = [number, number, number, number];

export interface LandFlags {
    /** Grid rows from pole to pole. */
    rows: number;
    /** Texels per row (one per possible dot of the widest row). */
    cols: number;
    /** Dot spacing in degrees. */
    step: number;
    /** `rows * cols` bytes, 255 (1.0 once sampled) where the dot at that grid position is land. Row 0 is the north. */
    data: Uint8Array;
}

/**
 * Land flags of the staggered dot grid, laid out for a data texture. It walks the grid exactly as
 * `landGrid` does, so texel (j, r) is the j-th dot of row r and the set bits match `landGrid(rows)`.
 */
export function landFlags(rowCount: number): LandFlags {
    const rows = Math.max(10, Math.round(rowCount));
    const step = 180 / rows;
    const cols = Math.ceil(360 / step) + 1;
    const data = new Uint8Array(rows * cols);
    for (let r = 0; r < rows; r++) {
        const lat = 90 - (r + 0.5) * step;
        const shift = r % 2 ? step / 2 : 0;
        let j = 0;
        for (let lng = -180 + shift + step / 2; lng < 180; lng += step, j++) {
            if (isLand(lat, lng)) data[r * cols + j] = 255;
        }
    }
    return { rows, cols, step, data };
}

/** Map coordinates in degrees from the west edge and the north edge. */
export function mapXY(lat: number, lng: number): [number, number] {
    return [lng + 180, 90 - lat];
}

/** One `[startX, startY, endX, endY]` per route in map degrees, at most `MAX_ROUTES`. */
export function packRoutes(routes: readonly { start: { lat: number; lng: number }; end: { lat: number; lng: number } }[]): number[][] {
    return routes.slice(0, MAX_ROUTES).map((r) => [...mapXY(r.start.lat, r.start.lng), ...mapXY(r.end.lat, r.end.lng)]);
}

/**
 * Any canvas `fillStyle` color (the browser's computed value, so `rgb()`, `color(srgb ...)`, ...) as an
 * RGBA tuple that keeps the alpha. Returns `fallback` for empty or invalid values, or without a DOM.
 */
export function cssToRgba(color: string, fallback: Rgba = [0, 0, 0, 0]): Rgba {
    if (!color || typeof document === 'undefined') return fallback;
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!ctx) return fallback;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return a ? [r / 255, g / 255, b / 255, a / 255] : fallback;
}
