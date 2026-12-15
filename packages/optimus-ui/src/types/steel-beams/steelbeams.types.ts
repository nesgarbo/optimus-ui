import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link SteelBeams.pt}
 * @group Interface
 */
export interface SteelBeamsPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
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
 * Defines valid pass-through options in SteelBeams.
 * @see {@link SteelBeamsPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type SteelBeamsPassThrough<I = unknown> = PassThrough<I, SteelBeamsPassThroughOptions<I>>;
