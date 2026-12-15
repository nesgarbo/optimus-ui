/**
 *
 * SwapGrid Design Tokens
 *
 * @module swapgrid
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace SwapGridTokenSections {
    interface Root {
        /**
         * Gap between cells
         *
         * @designToken swapgrid.gap
         */
        gap?: string;
    }

    interface Item {
        /**
         * Corner radius of a cell, used by its outline
         *
         * @designToken swapgrid.item.borderRadius
         */
        borderRadius?: string;
        /**
         * Shadow of the cell being dragged
         *
         * @designToken swapgrid.item.draggingShadow
         */
        draggingShadow?: string;
    }

    interface Ring {
        /**
         * Color of the focus, grabbed and drop target outlines
         *
         * @designToken swapgrid.ring.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface SwapGridDesignTokens extends DesignTokens<SwapGridDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: SwapGridTokenSections.Root;
    /**
     * Used to pass tokens of the item section
     */
    item?: SwapGridTokenSections.Item;
    /**
     * Used to pass tokens of the ring section
     */
    ring?: SwapGridTokenSections.Ring;
}
