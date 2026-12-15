import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link ElectricBorder.pt}
 * @group Interface
 */
export interface ElectricBorderPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the hidden SVG that holds the turbulence filter.
     */
    svg?: PassThroughOption<SVGSVGElement, I>;
    /**
     * Used to pass attributes to the element that wraps the border layers.
     */
    layers?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the distorted border stroke.
     */
    stroke?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the inner glow layer.
     */
    glowInner?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the outer glow layer.
     */
    glowOuter?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the blurred glow behind the content.
     */
    backgroundGlow?: PassThroughOption<HTMLDivElement, I>;
    /**
     * Used to pass attributes to the element that wraps the projected content.
     */
    content?: PassThroughOption<HTMLDivElement, I>;
}

/**
 * Defines valid pass-through options in ElectricBorder.
 * @see {@link ElectricBorderPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type ElectricBorderPassThrough<I = unknown> = PassThrough<I, ElectricBorderPassThroughOptions<I>>;
