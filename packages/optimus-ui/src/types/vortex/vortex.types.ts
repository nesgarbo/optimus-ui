import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Vortex.pt}
 * @group Interface
 */
export interface VortexPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the element that holds the waves.
     */
    background?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the SVG the waves are drawn in.
     */
    svg?: PassThroughOption<SVGSVGElement, I>;
    /**
     * Used to pass attributes to each wave.
     */
    wave?: PassThroughOption<SVGPathElement, I>;
    /**
     * Used to pass attributes to the element that wraps the projected content.
     */
    content?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in Vortex.
 * @see {@link VortexPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type VortexPassThrough<I = unknown> = PassThrough<I, VortexPassThroughOptions<I>>;
