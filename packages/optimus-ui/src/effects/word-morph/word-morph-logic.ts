/** Keyframes for one morph side: blur and opacity follow the classic gooey curve. `incoming` runs the curve forward. */
export function morphKeyframes(incoming: boolean, steps = 24): Keyframe[] {
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        const f = incoming ? t : 1 - t;
        const fraction = Math.max(f, 0.001);
        return { offset: t, opacity: Math.pow(fraction, 0.4), filter: `blur(${Math.min(8 / fraction - 8, 100)}px)` };
    });
}
