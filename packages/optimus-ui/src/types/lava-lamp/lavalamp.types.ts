import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link LavaLamp.pt}
 * @group Interface
 */
export interface LavaLampPassThroughOptions<I = unknown> {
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
 * Defines valid pass-through options in LavaLamp.
 * @see {@link LavaLampPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type LavaLampPassThrough<I = unknown> = PassThrough<I, LavaLampPassThroughOptions<I>>;
