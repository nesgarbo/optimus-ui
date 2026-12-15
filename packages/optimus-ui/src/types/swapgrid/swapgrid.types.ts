import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link SwapGrid.pt}
 * @group Interface
 */
export interface SwapGridPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the visually hidden live region that announces keyboard moves.
     */
    status?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in SwapGrid.
 * @see {@link SwapGridPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type SwapGridPassThrough<I = unknown> = PassThrough<I, SwapGridPassThroughOptions<I>>;

/**
 * Custom pass-through(pt) options of one cell.
 * @template I Type of instance.
 *
 * @see {@link SwapItem.pt}
 * @group Interface
 */
export interface SwapItemPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element, the element the directive sits on.
     */
    root?: PassThroughOption<HTMLElement, I>;
}

/**
 * Defines valid pass-through options in SwapItem.
 * @see {@link SwapItemPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type SwapItemPassThrough<I = unknown> = PassThrough<I, SwapItemPassThroughOptions<I>>;

/**
 * Payload of the `swapped` event.
 * @group Interface
 */
export interface SwapGridSwap {
    /**
     * Id of the item that was dragged or moved.
     */
    from: string;
    /**
     * Id of the item it traded places with.
     */
    to: string;
    /**
     * New order of all ids.
     */
    order: string[];
}
