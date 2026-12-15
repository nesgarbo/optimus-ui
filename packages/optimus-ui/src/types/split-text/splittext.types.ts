import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link SplitText.pt}
 * @group Interface
 */
export interface SplitTextPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the visually hidden copy of the text for screen readers.
     */
    sr?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to each group of pieces (a word or a line).
     */
    group?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to each animated piece.
     */
    unit?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in SplitText.
 * @see {@link SplitTextPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type SplitTextPassThrough<I = unknown> = PassThrough<I, SplitTextPassThroughOptions<I>>;
