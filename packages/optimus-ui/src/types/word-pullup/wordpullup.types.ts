import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link WordPullup.pt}
 * @group Interface
 */
export interface WordPullupPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the mask that clips each word.
     */
    mask?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to each word.
     */
    word?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in WordPullup.
 * @see {@link WordPullupPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type WordPullupPassThrough<I = unknown> = PassThrough<I, WordPullupPassThroughOptions<I>>;
