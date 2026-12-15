import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link ShineBorder.pt}
 * @group Interface
 */
export interface ShineBorderPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
}

/**
 * Defines valid pass-through options in ShineBorder.
 * @see {@link ShineBorderPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type ShineBorderPassThrough<I = unknown> = PassThrough<I, ShineBorderPassThroughOptions<I>>;
