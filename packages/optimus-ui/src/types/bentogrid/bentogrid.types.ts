import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link BentoGrid.pt}
 * @group Interface
 */
export interface BentoGridPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
}

/**
 * Defines valid pass-through options in BentoGrid.
 * @see {@link BentoGridPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type BentoGridPassThrough<I = unknown> = PassThrough<I, BentoGridPassThroughOptions<I>>;

/**
 * Custom pass-through(pt) options of one tile.
 * @template I Type of instance.
 *
 * @see {@link BentoItem.pt}
 * @group Interface
 */
export interface BentoItemPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the decorative background layer.
     */
    background?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the foreground layer.
     */
    foreground?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in BentoItem.
 * @see {@link BentoItemPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type BentoItemPassThrough<I = unknown> = PassThrough<I, BentoItemPassThroughOptions<I>>;
