import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link RetroGrid.pt}
 * @group Interface
 */
export interface RetroGridPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the perspective stage.
     */
    stage?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the tilted plane.
     */
    plane?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the scrolling grid lines.
     */
    lines?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the fade at the top and bottom edges.
     */
    fade?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in RetroGrid.
 * @see {@link RetroGridPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type RetroGridPassThrough<I = unknown> = PassThrough<I, RetroGridPassThroughOptions<I>>;
