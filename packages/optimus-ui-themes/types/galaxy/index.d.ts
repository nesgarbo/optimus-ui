/**
 *
 * Galaxy Design Tokens
 *
 * @module galaxy
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace GalaxyTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken galaxy.background
         */
        background?: string;
    }
}

/**
 * Design Tokens
 */
export interface GalaxyDesignTokens extends DesignTokens<GalaxyDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: GalaxyTokenSections.Root;
}
