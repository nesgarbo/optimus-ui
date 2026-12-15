/**
 *
 * FuzzyText Design Tokens
 *
 * @module fuzzytext
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace FuzzyTextTokenSections {
    interface Root {
        /**
         * Color of the drawn text. Defaults to the inherited color.
         *
         * @designToken fuzzyText.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface FuzzyTextDesignTokens extends DesignTokens<FuzzyTextDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: FuzzyTextTokenSections.Root;
}
