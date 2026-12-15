import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Galaxy.pt}
 * @group Interface
 */
export interface GalaxyPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the canvas the effect is drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
}

/**
 * Defines valid pass-through options in Galaxy.
 * @see {@link GalaxyPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type GalaxyPassThrough<I = unknown> = PassThrough<I, GalaxyPassThroughOptions<I>>;
