/**
 *
 * Flickering Grid Design Tokens
 *
 * @module flickeringgrid
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace FlickeringGridTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken flickeringgrid.background
         */
        background?: string;
    }
    interface Square {
        /**
         * Color of the squares
         *
         * @designToken flickeringgrid.square.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface FlickeringGridDesignTokens extends DesignTokens<FlickeringGridDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: FlickeringGridTokenSections.Root;
    /**
     * Used to pass tokens of the square section
     */
    square?: FlickeringGridTokenSections.Square;
}
