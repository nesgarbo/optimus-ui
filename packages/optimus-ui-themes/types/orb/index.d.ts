/**
 *
 * Orb Design Tokens
 *
 * @module orb
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace OrbTokenSections {
    interface Root {
        /**
         * Background of the element the effect is drawn on
         *
         * @designToken orb.background
         */
        background?: string;
    }
}

/**
 * Design Tokens
 */
export interface OrbDesignTokens extends DesignTokens<OrbDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: OrbTokenSections.Root;
}
