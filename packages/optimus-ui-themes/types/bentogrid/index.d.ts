/**
 *
 * BentoGrid Design Tokens
 *
 * @module bentogrid
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace BentoGridTokenSections {
    interface Root {
        /**
         * Gap between tiles
         *
         * @designToken bentogrid.gap
         */
        gap?: string;
        /**
         * Height of one grid row
         *
         * @designToken bentogrid.rowHeight
         */
        rowHeight?: string;
    }

    interface Item {
        /**
         * Background of a tile
         *
         * @designToken bentogrid.item.background
         */
        background?: string;
        /**
         * Border color of a tile
         *
         * @designToken bentogrid.item.borderColor
         */
        borderColor?: string;
        /**
         * Corner radius of a tile
         *
         * @designToken bentogrid.item.borderRadius
         */
        borderRadius?: string;
        /**
         * Color of the inner shadow of a tile
         *
         * @designToken bentogrid.item.shadowColor
         */
        shadowColor?: string;
    }
}

/**
 * Design Tokens
 */
export interface BentoGridDesignTokens extends DesignTokens<BentoGridDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: BentoGridTokenSections.Root;
    /**
     * Used to pass tokens of the item section
     */
    item?: BentoGridTokenSections.Item;
}
