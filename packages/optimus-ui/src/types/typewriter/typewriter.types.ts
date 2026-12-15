import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Typewriter.pt}
 * @group Interface
 */
export interface TypewriterPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the visually hidden copy of the text for screen readers.
     */
    sr?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the element that shows the typed characters.
     */
    text?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the blinking cursor.
     */
    cursor?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in Typewriter.
 * @see {@link TypewriterPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type TypewriterPassThrough<I = unknown> = PassThrough<I, TypewriterPassThroughOptions<I>>;
