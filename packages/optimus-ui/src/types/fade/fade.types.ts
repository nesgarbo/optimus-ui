import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Fade.pt}
 * @group Interface
 */
export interface FadePassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the element that fades and slides.
     */
    content?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Fade.
 * @see {@link FadePassThroughOptions}
 *
 * @template I Type of instance.
 */
export type FadePassThrough<I = unknown> = PassThrough<I, FadePassThroughOptions<I>>;

/**
 * Slide origin of the content.
 * @group Interface
 */
export type FadeDirection = 'up' | 'down' | 'left' | 'right';
