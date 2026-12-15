/** Wrap a time value into [0, duration). */
export function wrapTime(time: number, duration: number): number {
    if (duration <= 0) return 0;
    return ((time % duration) + duration) % duration;
}

/**
 * Animation time after dragging the marquee by `delta` pixels.
 * Dragging forward (negative delta on the scroll axis) advances a normal marquee and rewinds a reversed one.
 */
export function dragToTime(startTime: number, delta: number, size: number, duration: number, reverse: boolean): number {
    if (size <= 0) return startTime;
    const shift = (-delta / size) * duration;
    return wrapTime(startTime + (reverse ? -shift : shift), duration);
}
