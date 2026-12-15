import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link FuzzyText.pt}
 * @group Interface
 */
export interface FuzzyTextPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the visually hidden copy of the text for screen readers.
     */
    sr?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the canvas the text is drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
}

/**
 * Defines valid pass-through options in FuzzyText.
 * @see {@link FuzzyTextPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type FuzzyTextPassThrough<I = unknown> = PassThrough<I, FuzzyTextPassThroughOptions<I>>;
