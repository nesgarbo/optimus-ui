/**
 *
 * SplitText Design Tokens
 *
 * @module splittext
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace SplitTextTokenSections {
    interface Root {
        /**
         * Text color. Defaults to the inherited color.
         *
         * @designToken splitText.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface SplitTextDesignTokens extends DesignTokens<SplitTextDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: SplitTextTokenSections.Root;
}
