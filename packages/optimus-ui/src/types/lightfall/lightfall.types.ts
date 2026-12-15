import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Lightfall.pt}
 * @group Interface
 */
export interface LightfallPassThroughOptions<I = unknown> {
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
 * Defines valid pass-through options in Lightfall.
 * @see {@link LightfallPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type LightfallPassThrough<I = unknown> = PassThrough<I, LightfallPassThroughOptions<I>>;
