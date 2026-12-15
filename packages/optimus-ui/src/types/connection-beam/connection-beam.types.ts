import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link ConnectionBeam.pt}
 * @group Interface
 */
export interface ConnectionBeamPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the SVG the paths are drawn in.
     */
    svg?: PassThroughOption<SVGSVGElement, I>;
    /**
     * Used to pass attributes to the static path under the beam.
     */
    path?: PassThroughOption<SVGPathElement, I>;
    /**
     * Used to pass attributes to the path that carries the animated gradient.
     */
    beam?: PassThroughOption<SVGPathElement, I>;
}

/**
 * Defines valid pass-through options in ConnectionBeam.
 * @see {@link ConnectionBeamPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type ConnectionBeamPassThrough<I = unknown> = PassThrough<I, ConnectionBeamPassThroughOptions<I>>;
