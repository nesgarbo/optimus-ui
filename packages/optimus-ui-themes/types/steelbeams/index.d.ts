/**
 *
 * Steel Beams Design Tokens
 *
 * @module steelbeams
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace SteelBeamsTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken steelBeams.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken steelBeams.color
         */
        color?: string;
    }

    interface Light {
        /**
         * Color of the highlight
         *
         * @designToken steelBeams.light.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface SteelBeamsDesignTokens extends DesignTokens<SteelBeamsDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: SteelBeamsTokenSections.Root;
    /**
     * Used to pass tokens of the light section
     */
    light?: SteelBeamsTokenSections.Light;
}
