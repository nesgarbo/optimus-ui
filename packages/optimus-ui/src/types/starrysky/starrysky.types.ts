import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link StarrySky.pt}
 * @group Interface
 */
export interface StarrySkyPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the canvas the stars are drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
}

/**
 * Defines valid pass-through options in StarrySky.
 * @see {@link StarrySkyPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type StarrySkyPassThrough<I = unknown> = PassThrough<I, StarrySkyPassThroughOptions<I>>;
