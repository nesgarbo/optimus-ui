import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link GlitchText.pt}
 * @group Interface
 */
export interface GlitchTextPassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the real text.
     */
    base?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the first decorative copy.
     */
    layerFirst?: PassThroughOption<HTMLSpanElement, I>;
    /**
     * Used to pass attributes to the second decorative copy.
     */
    layerSecond?: PassThroughOption<HTMLSpanElement, I>;
}

/**
 * Defines valid pass-through options in GlitchText.
 * @see {@link GlitchTextPassThroughOptions}
 *
 * @template I Type of instance.
 */
export type GlitchTextPassThrough<I = unknown> = PassThrough<I, GlitchTextPassThroughOptions<I>>;
