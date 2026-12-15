import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Gridpattern.pt}
 * @group Interface
 */
export interface GridpatternPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the layer that draws the grid.
     */
    pattern?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the vignette over the grid.
     */
    fade?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Gridpattern.
 * @see {@link GridpatternPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type GridpatternPassThrough<I = unknown> = PassThrough<I, GridpatternPassThroughOptions<I>>;
