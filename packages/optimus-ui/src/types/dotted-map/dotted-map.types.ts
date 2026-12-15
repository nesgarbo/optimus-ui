import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link DottedMap.pt}
 * @group Interface
 */
export interface DottedMapPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the canvas the map is drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
}

/**
 * Defines valid pass-through options in DottedMap.
 * @see {@link DottedMapPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type DottedMapPassThrough<I = unknown> = PassThrough<I, DottedMapPassThroughOptions<I>>;
