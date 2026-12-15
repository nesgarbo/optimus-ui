import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Halo.pt}
 * @group Interface
 */
export interface HaloPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the wrapper that positions the glow.
     */
    background?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the glowing circle.
     */
    circle?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Halo.
 * @see {@link HaloPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type HaloPassThrough<I = unknown> = PassThrough<I, HaloPassThroughOptions<I>>;
