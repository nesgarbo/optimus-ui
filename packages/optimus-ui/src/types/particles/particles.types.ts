import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link Particles.pt}
 * @group Interface
 */
export interface ParticlesPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the WebGPU and Canvas2D canvases the particles are drawn on.
     */
    canvas?: PassThroughOption<HTMLCanvasElement, I>;
}

/**
 * Defines valid pass-through options in Particles.
 * @see {@link ParticlesPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type ParticlesPassThrough<I = unknown> = PassThrough<I, ParticlesPassThroughOptions<I>>;
