import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link CrypticText.pt}
 * @group Interface
 */
export interface CrypticTextPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the visually hidden copy of the text for screen readers.
     */
    sr?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the animated characters.
     */
    text?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in CrypticText.
 * @see {@link CrypticTextPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type CrypticTextPassThrough<I = unknown> = PassThrough<I, CrypticTextPassThroughOptions<I>>;
