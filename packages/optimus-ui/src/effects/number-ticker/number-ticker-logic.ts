/** Exponential ease out: fast start, long soft landing. */
export function easeOutExpo(t: number): number {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}
