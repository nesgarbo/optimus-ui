import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link RippleEffect.pt}
 * @group Interface
 */
export interface RippleEffectPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the layer that holds the rings.
     */
    rings?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to a single ring.
     */
    ring?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in RippleEffect.
 * @see {@link RippleEffectPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type RippleEffectPassThrough<I = unknown> = PassThrough<I, RippleEffectPassThroughOptions<I>>;
