import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Noise.pt}
 * @group Interface
 */
export interface NoisePassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the canvas the grain is drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
}

/**
 * Defines valid pass-through options in Noise.
 * @see {@link NoisePassThroughOptions}
 *
 * @template I Type of instance.
 */
export type NoisePassThrough<I = unknown> = PassThrough<I, NoisePassThroughOptions<I>>;
