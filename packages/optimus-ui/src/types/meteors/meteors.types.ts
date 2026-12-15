import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Meteors.pt}
 * @group Interface
 */
export interface MeteorsPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the layer that holds the meteors.
     */
    field?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to a single meteor.
     */
    meteor?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the tail of a meteor.
     */
    tail?: PassThroughOption<HTMLElement, I>;
}

/**
 * Defines valid pass-through options in Meteors.
 * @see {@link MeteorsPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type MeteorsPassThrough<I = unknown> = PassThrough<I, MeteorsPassThroughOptions<I>>;
