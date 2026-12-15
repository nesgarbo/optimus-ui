import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Aurora.pt}
 * @group Interface
 */
export interface AuroraPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the canvas the effect is drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
    /**
     * Used to pass attributes to the element that wraps the projected content.
     */
    content?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Aurora.
 * @see {@link AuroraPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type AuroraPassThrough<I = unknown> = PassThrough<I, AuroraPassThroughOptions<I>>;

/**
 * Three gradient colors. Any CSS color works, including `var(--p-primary-color)`.
 * @group Interface
 */
export type AuroraColors = [string, string, string];
