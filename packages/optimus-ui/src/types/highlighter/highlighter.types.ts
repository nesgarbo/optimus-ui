import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Highlighter.pt}
 * @group Interface
 */
export interface HighlighterPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the SVG that draws box, circle, crossed-off and bracket shapes.
     */
    svg?: PassThroughOption<SVGElement, I>;
    /**
     * Used to pass attributes to each stroke of the SVG shape.
     */
    path?: PassThroughOption<SVGPathElement, I>;
}

/**
 * Defines valid pass-through options in Highlighter.
 * @see {@link HighlighterPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type HighlighterPassThrough<I = unknown> = PassThrough<I, HighlighterPassThroughOptions<I>>;
