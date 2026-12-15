/**
 *
 * WordMorph Design Tokens
 *
 * @module wordmorph
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace WordMorphTokenSections {
    interface Root {
        /**
         * Text color. Defaults to the inherited color.
         *
         * @designToken wordMorph.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface WordMorphDesignTokens extends DesignTokens<WordMorphDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: WordMorphTokenSections.Root;
}
