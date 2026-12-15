import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Dotpattern.pt}
 * @group Interface
 */
export interface DotpatternPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the layer that draws the dots.
     */
    pattern?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Dotpattern.
 * @see {@link DotpatternPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type DotpatternPassThrough<I = unknown> = PassThrough<I, DotpatternPassThroughOptions<I>>;
