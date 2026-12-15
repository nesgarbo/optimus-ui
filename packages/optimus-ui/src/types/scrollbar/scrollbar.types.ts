import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Scrollbar.pt}
 * @group Interface
 */
export interface ScrollbarPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the native scrolling element.
     */
    viewport?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the element that wraps the projected content.
     */
    content?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the scrollbar track.
     */
    track?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the draggable thumb.
     */
    thumb?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Scrollbar.
 * @see {@link ScrollbarPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type ScrollbarPassThrough<I = unknown> = PassThrough<I, ScrollbarPassThroughOptions<I>>;
