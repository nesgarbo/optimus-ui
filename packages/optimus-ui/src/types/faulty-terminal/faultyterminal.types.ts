import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link FaultyTerminal.pt}
 * @group Interface
 */
export interface FaultyTerminalPassThroughOptions<I = unknown> {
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
 * Defines valid pass-through options in FaultyTerminal.
 * @see {@link FaultyTerminalPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type FaultyTerminalPassThrough<I = unknown> = PassThrough<I, FaultyTerminalPassThroughOptions<I>>;
