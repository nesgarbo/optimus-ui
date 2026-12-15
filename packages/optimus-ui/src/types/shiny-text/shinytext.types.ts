import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link ShinyText.pt}
 * @group Interface
 */
export interface ShinyTextPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
}

/**
 * Defines valid pass-through options in ShinyText.
 * @see {@link ShinyTextPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type ShinyTextPassThrough<I = unknown> = PassThrough<I, ShinyTextPassThroughOptions<I>>;
