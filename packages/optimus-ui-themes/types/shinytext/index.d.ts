/**
 *
 * ShinyText Design Tokens
 *
 * @module shinytext
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace ShinyTextTokenSections {
    interface Root {
        /**
         * Base color of the text
         *
         * @designToken shinyText.color
         */
        color?: string;
    }

    interface Shimmer {
        /**
         * Color of the sweeping light
         *
         * @designToken shinyText.shimmer.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface ShinyTextDesignTokens extends DesignTokens<ShinyTextDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: ShinyTextTokenSections.Root;
    /**
     * Used to pass tokens of the shimmer section
     */
    shimmer?: ShinyTextTokenSections.Shimmer;
}
