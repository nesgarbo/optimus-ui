/**
 *
 * GlitchText Design Tokens
 *
 * @module glitchtext
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace GlitchTextTokenSections {
    interface Layers {
        /**
         * Solid color behind the copies. Match the surface the text sits on.
         *
         * @designToken glitchText.layers.background
         */
        background?: string;
    }

    interface Shadows {
        /**
         * Text shadow of the first copy
         *
         * @designToken glitchText.shadows.first
         */
        first?: string;
        /**
         * Text shadow of the second copy
         *
         * @designToken glitchText.shadows.second
         */
        second?: string;
    }
}

/**
 * Design Tokens
 */
export interface GlitchTextDesignTokens extends DesignTokens<GlitchTextDesignTokens> {
    /**
     * Used to pass tokens of the layers section
     */
    layers?: GlitchTextTokenSections.Layers;
    /**
     * Used to pass tokens of the shadows section
     */
    shadows?: GlitchTextTokenSections.Shadows;
}
