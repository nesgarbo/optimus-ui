/**
 *
 * Highlighter Design Tokens
 *
 * @module highlighter
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace HighlighterTokenSections {
    interface Root {
        /**
         * Marker color
         *
         * @designToken highlighter.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface HighlighterDesignTokens extends DesignTokens<HighlighterDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: HighlighterTokenSections.Root;
}
