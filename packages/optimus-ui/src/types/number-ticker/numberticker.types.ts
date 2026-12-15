import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link NumberTicker.pt}
 * @group Interface
 */
export interface NumberTickerPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the visually hidden final value for screen readers.
     */
    sr?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the element that shows the counting value.
     */
    value?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in NumberTicker.
 * @see {@link NumberTickerPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type NumberTickerPassThrough<I = unknown> = PassThrough<I, NumberTickerPassThroughOptions<I>>;
