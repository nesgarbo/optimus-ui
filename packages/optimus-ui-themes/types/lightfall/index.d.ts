/**
 *
 * Lightfall Design Tokens
 *
 * @module lightfall
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace LightfallTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken lightfall.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken lightfall.color
         */
        color?: string;
    }

    interface Beam {
        /**
         * Color of the beam
         *
         * @designToken lightfall.beam.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface LightfallDesignTokens extends DesignTokens<LightfallDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: LightfallTokenSections.Root;
    /**
     * Used to pass tokens of the beam section
     */
    beam?: LightfallTokenSections.Beam;
}
