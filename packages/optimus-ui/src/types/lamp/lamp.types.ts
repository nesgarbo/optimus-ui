import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Lamp.pt}
 * @group Interface
 */
export interface LampPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to a light cone.
     */
    cone?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the inner edge mask of a cone.
     */
    inner?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the outer edge mask of a cone.
     */
    outer?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the blurred bottom shade.
     */
    bottom?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the large glow.
     */
    glowLarge?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the small glow.
     */
    glowSmall?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the bright line.
     */
    line?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the top cover.
     */
    top?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Lamp.
 * @see {@link LampPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type LampPassThrough<I = unknown> = PassThrough<I, LampPassThroughOptions<I>>;
