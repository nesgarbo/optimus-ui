/**
 *
 * Aurora Design Tokens
 *
 * @module aurora
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace AuroraTokenSections {
    interface Root {
        /**
         * Background of the element the aurora is drawn on
         *
         * @designToken aurora.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken aurora.color
         */
        color?: string;
    }

    interface Bands {
        /**
         * First gradient color
         *
         * @designToken aurora.bands.first
         */
        first?: string;
        /**
         * Second gradient color
         *
         * @designToken aurora.bands.second
         */
        second?: string;
        /**
         * Third gradient color
         *
         * @designToken aurora.bands.third
         */
        third?: string;
    }
}

/**
 * Design Tokens
 */
export interface AuroraDesignTokens extends DesignTokens<AuroraDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: AuroraTokenSections.Root;
    /**
     * Used to pass tokens of the bands section
     */
    bands?: AuroraTokenSections.Bands;
}
