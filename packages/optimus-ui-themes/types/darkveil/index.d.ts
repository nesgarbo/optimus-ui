/**
 *
 * Dark Veil Design Tokens
 *
 * @module darkveil
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace DarkVeilTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken darkVeil.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken darkVeil.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface DarkVeilDesignTokens extends DesignTokens<DarkVeilDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: DarkVeilTokenSections.Root;
}
