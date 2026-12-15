import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link WordRotation.pt}
 * @group Interface
 */
export interface WordRotationPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to each word.
     */
    word?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in WordRotation.
 * @see {@link WordRotationPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type WordRotationPassThrough<I = unknown> = PassThrough<I, WordRotationPassThroughOptions<I>>;
