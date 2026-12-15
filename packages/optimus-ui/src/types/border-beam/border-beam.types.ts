import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link BorderBeam.pt}
 * @group Interface
 */
export interface BorderBeamPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the element that carries the travelling beam.
     */
    border?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in BorderBeam.
 * @see {@link BorderBeamPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type BorderBeamPassThrough<I = unknown> = PassThrough<I, BorderBeamPassThroughOptions<I>>;
