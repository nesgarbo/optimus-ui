type Curve = [number, number, number, number, number, number, number, number, number, number, number, number];
const FIRST: Curve = [-380, -189, -380, -189, -312, 216, 152, 343, 616, 470, 684, 875];
const LAST: Curve = [-37, -581, -37, -581, 31, -176, 495, -49, 959, 78, 1027, 483];

/** Interpolate `count` curves between the first and the last reference curve. */
export function beamPaths(count: number): string[] {
    const n = Math.max(0, Math.floor(count));
    return Array.from({ length: n }, (_, i) => {
        const t = n > 1 ? i / (n - 1) : 0;
        const [mx, my, c1x, c1y, c2x, c2y, c3x, c3y, c4x, c4y, c5x, c5y] = FIRST.map((a, k) => a + t * (LAST[k] - a));
        return `M${mx} ${my}C${c1x} ${c1y} ${c2x} ${c2y} ${c3x} ${c3y}C${c4x} ${c4y} ${c5x} ${c5y} ${c5x} ${c5y}`;
    });
}

export interface BeamTiming {
    /** Start delay in seconds. */
    delay: number;
    /** Pass duration in seconds. */
    duration: number;
    /** Final y2 of the gradient in percent. */
    y2: number;
}

/** Seeded timings so server and browser agree. */
export function beamTimings(count: number, seed = 7): BeamTiming[] {
    let s = seed >>> 0;
    const rand = () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return Array.from({ length: Math.max(0, Math.floor(count)) }, () => ({ delay: rand() * 10, duration: 10 + rand() * 10, y2: 93 + rand() * 8 }));
}
