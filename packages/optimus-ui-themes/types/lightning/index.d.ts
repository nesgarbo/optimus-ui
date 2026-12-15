/**
 *
 * Lightning Design Tokens
 *
 * @module lightning
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace LightningTokenSections {
    interface Root {
        /**
         * Background of the element the effect is drawn on
         *
         * @designToken lightning.background
         */
        background?: string;
    }
}

/**
 * Design Tokens
 */
export interface LightningDesignTokens extends DesignTokens<LightningDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: LightningTokenSections.Root;
}
