/**
 *
 * Grid Scan Design Tokens
 *
 * @module gridscan
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace GridScanTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken gridscan.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken gridscan.color
         */
        color?: string;
    }

    interface Grid {
        /**
         * Color of the grid lines
         *
         * @designToken gridscan.grid.color
         */
        color?: string;
    }

    interface Scan {
        /**
         * Color of the scan line
         *
         * @designToken gridscan.scan.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface GridScanDesignTokens extends DesignTokens<GridScanDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: GridScanTokenSections.Root;
    /**
     * Used to pass tokens of the grid section
     */
    grid?: GridScanTokenSections.Grid;
    /**
     * Used to pass tokens of the scan section
     */
    scan?: GridScanTokenSections.Scan;
}
