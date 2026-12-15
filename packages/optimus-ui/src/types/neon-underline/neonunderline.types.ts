import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link NeonUnderline.pt}
 * @group Interface
 */
export interface NeonUnderlinePassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
}

/**
 * Defines valid pass-through options in NeonUnderline.
 * @see {@link NeonUnderlinePassThroughOptions}
 *
 * @template I Type of instance.
 */
export type NeonUnderlinePassThrough<I = unknown> = PassThrough<I, NeonUnderlinePassThroughOptions<I>>;
