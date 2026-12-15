import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link WordMorph.pt}
 * @group Interface
 */
export interface WordMorphPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the visually hidden copy of the text for screen readers.
     */
    sr?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the stage that holds the two animated words.
     */
    stage?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to each animated word.
     */
    word?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the SVG that holds the threshold filter.
     */
    svg?: PassThroughOption<SVGElement, I>;
}

/**
 * Defines valid pass-through options in WordMorph.
 * @see {@link WordMorphPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type WordMorphPassThrough<I = unknown> = PassThrough<I, WordMorphPassThroughOptions<I>>;
