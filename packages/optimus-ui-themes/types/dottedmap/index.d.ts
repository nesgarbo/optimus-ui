/**
 *
 * Dotted Map Design Tokens
 *
 * @module dottedmap
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace DottedMapTokenSections {
    interface Root {
        /**
         * Color of the connection lines
         *
         * @designToken dottedMap.lineColor
         */
        lineColor?: string;
        /**
         * Color of the land dots
         *
         * @designToken dottedMap.mapColor
         */
        mapColor?: string;
        /**
         * Fill behind the map
         *
         * @designToken dottedMap.background
         */
        background?: string;
    }
}

/**
 * Design Tokens
 */
export interface DottedMapDesignTokens extends DesignTokens<DottedMapDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: DottedMapTokenSections.Root;
}
