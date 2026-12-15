/**
 *
 * Retro Grid Design Tokens
 *
 * @module retrogrid
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace RetroGridTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken retrogrid.background
         */
        background?: string;
    }
    interface Grid {
        /**
         * Color of the grid lines
         *
         * @designToken retrogrid.grid.color
         */
        color?: string;
        /**
         * Size of a cell
         *
         * @designToken retrogrid.grid.size
         */
        size?: string;
        /**
         * Tilt of the grid plane
         *
         * @designToken retrogrid.grid.angle
         */
        angle?: string;
        /**
         * Duration of one scroll loop
         *
         * @designToken retrogrid.grid.duration
         */
        duration?: string;
    }
    interface Fade {
        /**
         * Color at the top and bottom edges
         *
         * @designToken retrogrid.fade.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface RetroGridDesignTokens extends DesignTokens<RetroGridDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: RetroGridTokenSections.Root;
    /**
     * Used to pass tokens of the grid section
     */
    grid?: RetroGridTokenSections.Grid;
    /**
     * Used to pass tokens of the fade section
     */
    fade?: RetroGridTokenSections.Fade;
}
