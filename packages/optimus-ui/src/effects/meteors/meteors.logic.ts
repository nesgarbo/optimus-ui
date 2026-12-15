export interface MeteorSpec {
    /** Horizontal start in percent of the width. */
    left: number;
    /** Animation delay in seconds. */
    delay: number;
    /** Animation duration in seconds. */
    duration: number;
}

/** Deterministic meteor layout (seeded, so server and browser render the same markup). */
export function meteorSpecs(count: number, minDuration: number, maxDuration: number, seed = 1): MeteorSpec[] {
    let s = seed >>> 0;
    const rand = () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return Array.from({ length: Math.max(0, Math.floor(count)) }, () => ({
        left: Math.round(rand() * 1000) / 10,
        delay: Math.round(rand() * 1200) / 100,
        duration: Math.round((minDuration + rand() * Math.max(0, maxDuration - minDuration)) * 10) / 10
    }));
}
