import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Orb.pt}
 * @group Interface
 */
export interface OrbPassThroughOptions<I = unknown> {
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
 * Defines valid pass-through options in Orb.
 * @see {@link OrbPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type OrbPassThrough<I = unknown> = PassThrough<I, OrbPassThroughOptions<I>>;
