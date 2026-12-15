import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link CircularText.pt}
 * @group Interface
 */
export interface CircularTextPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the visually hidden copy of the text for screen readers.
     */
    sr?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the spinning ring.
     */
    ring?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to each letter.
     */
    letter?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in CircularText.
 * @see {@link CircularTextPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type CircularTextPassThrough<I = unknown> = PassThrough<I, CircularTextPassThroughOptions<I>>;
