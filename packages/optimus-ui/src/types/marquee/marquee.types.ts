import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Marquee.pt}
 * @group Interface
 */
export interface MarqueePassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the track that holds the repeated groups.
     */
    track?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to each repeated group of items.
     */
    group?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Marquee.
 * @see {@link MarqueePassThroughOptions}
 *
 * @template I Type of instance.
 */
export type MarqueePassThrough<I = unknown> = PassThrough<I, MarqueePassThroughOptions<I>>;
