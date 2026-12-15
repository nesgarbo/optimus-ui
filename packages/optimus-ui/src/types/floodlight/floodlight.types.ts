import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Floodlight.pt}
 * @group Interface
 */
export interface FloodlightPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to each of the two sides that carry the beams.
     */
    side?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to each beam.
     */
    beam?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Floodlight.
 * @see {@link FloodlightPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type FloodlightPassThrough<I = unknown> = PassThrough<I, FloodlightPassThroughOptions<I>>;
