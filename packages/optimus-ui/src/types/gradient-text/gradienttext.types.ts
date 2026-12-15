import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link GradientText.pt}
 * @group Interface
 */
export interface GradientTextPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
}

/**
 * Defines valid pass-through options in GradientText.
 * @see {@link GradientTextPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type GradientTextPassThrough<I = unknown> = PassThrough<I, GradientTextPassThroughOptions<I>>;
