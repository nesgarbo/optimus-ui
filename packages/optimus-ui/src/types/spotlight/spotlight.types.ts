import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Spotlight.pt}
 * @group Interface
 */
export interface SpotlightPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the beam of light.
     */
    light?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Spotlight.
 * @see {@link SpotlightPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type SpotlightPassThrough<I = unknown> = PassThrough<I, SpotlightPassThroughOptions<I>>;
