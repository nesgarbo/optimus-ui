import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link BackgroundBeams.pt}
 * @group Interface
 */
export interface BackgroundBeamsPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the layer that holds the beams.
     */
    background?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the SVG that draws the beams.
     */
    svg?: PassThroughOption<SVGSVGElement, I>;
    /**
     * Used to pass attributes to a beam line.
     */
    path?: PassThroughOption<SVGPathElement, I>;
}

/**
 * Defines valid pass-through options in BackgroundBeams.
 * @see {@link BackgroundBeamsPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type BackgroundBeamsPassThrough<I = unknown> = PassThrough<I, BackgroundBeamsPassThroughOptions<I>>;
