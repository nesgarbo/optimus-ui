import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Lightning.pt}
 * @group Interface
 */
export interface LightningPassThroughOptions<I = unknown> {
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
 * Defines valid pass-through options in Lightning.
 * @see {@link LightningPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type LightningPassThrough<I = unknown> = PassThrough<I, LightningPassThroughOptions<I>>;
