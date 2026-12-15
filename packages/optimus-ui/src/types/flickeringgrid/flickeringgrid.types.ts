import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link FlickeringGrid.pt}
 * @group Interface
 */
export interface FlickeringGridPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the canvas the squares are drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
}

/**
 * Defines valid pass-through options in FlickeringGrid.
 * @see {@link FlickeringGridPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type FlickeringGridPassThrough<I = unknown> = PassThrough<I, FlickeringGridPassThroughOptions<I>>;
