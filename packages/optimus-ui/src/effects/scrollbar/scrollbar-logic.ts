export interface ThumbMetrics {
    /** Thumb length in px. */
    size: number;
    /** Thumb offset along the track in px. */
    offset: number;
    /** False when the content fits and no thumb is needed. */
    visible: boolean;
}

/** Compute the thumb geometry from the viewport and content sizes. */
export function thumbMetrics(client: number, scrollSize: number, scrollPos: number, track: number, minThumb = 24): ThumbMetrics {
    if (scrollSize <= client + 1 || track <= 0) return { size: 0, offset: 0, visible: false };
    const size = Math.min(track, Math.max(minThumb, (client / scrollSize) * track));
    const maxScroll = scrollSize - client;
    const offset = (Math.min(Math.max(scrollPos, 0), maxScroll) / maxScroll) * (track - size);
    return { size, offset, visible: true };
}

/** Scroll position matching a thumb offset (inverse of `thumbMetrics`). */
export function scrollFromThumb(offset: number, thumbSize: number, track: number, client: number, scrollSize: number): number {
    const free = track - thumbSize;
    if (free <= 0) return 0;
    return (Math.min(Math.max(offset, 0), free) / free) * (scrollSize - client);
}
