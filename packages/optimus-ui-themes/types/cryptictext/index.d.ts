/**
 *
 * CrypticText Design Tokens
 *
 * @module cryptictext
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace CrypticTextTokenSections {
    interface Root {
        /**
         * Text color. Defaults to the inherited color.
         *
         * @designToken crypticText.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface CrypticTextDesignTokens extends DesignTokens<CrypticTextDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: CrypticTextTokenSections.Root;
}
