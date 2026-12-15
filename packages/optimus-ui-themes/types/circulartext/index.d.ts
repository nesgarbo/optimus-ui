/**
 *
 * CircularText Design Tokens
 *
 * @module circulartext
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace CircularTextTokenSections {
    interface Root {
        /**
         * Text color. Defaults to the inherited color.
         *
         * @designToken circularText.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface CircularTextDesignTokens extends DesignTokens<CircularTextDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: CircularTextTokenSections.Root;
}
