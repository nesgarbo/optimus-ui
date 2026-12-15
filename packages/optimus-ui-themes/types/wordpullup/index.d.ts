/**
 *
 * WordPullup Design Tokens
 *
 * @module wordpullup
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace WordPullupTokenSections {
    interface Root {
        /**
         * Text color. Defaults to the inherited color.
         *
         * @designToken wordPullup.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface WordPullupDesignTokens extends DesignTokens<WordPullupDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: WordPullupTokenSections.Root;
}
