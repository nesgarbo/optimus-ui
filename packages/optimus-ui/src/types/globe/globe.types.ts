import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Globe.pt}
 * @group Interface
 */
export interface GlobePassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the canvas the globe is drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
}

/**
 * Defines valid pass-through options in Globe.
 * @see {@link GlobePassThroughOptions}
 *
 * @template I Type of instance.
 */
export type GlobePassThrough<I = unknown> = PassThrough<I, GlobePassThroughOptions<I>>;
