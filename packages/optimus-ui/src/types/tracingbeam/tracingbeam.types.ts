import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link TracingBeam.pt}
 * @group Interface
 */
export interface TracingBeamPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the rail that holds the dot and the line.
     */
    rail?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the dot at the top of the rail.
     */
    dot?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the inner core of the dot.
     */
    dotCore?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the unlit line.
     */
    line?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the lit part of the line.
     */
    glow?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the element that wraps the projected content.
     */
    content?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in TracingBeam.
 * @see {@link TracingBeamPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type TracingBeamPassThrough<I = unknown> = PassThrough<I, TracingBeamPassThroughOptions<I>>;

/**
 * Beam gradient colors, from top to bottom. Any CSS color works.
 * @group Interface
 */
export type TracingBeamGradient = [string, string, string];
