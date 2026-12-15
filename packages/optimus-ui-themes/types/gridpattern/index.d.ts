/**
 *
 * Grid Pattern Design Tokens
 *
 * @module gridpattern
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace GridpatternTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken gridpattern.background
         */
        background?: string;
    }
    interface Grid {
        /**
         * Color of the grid lines
         *
         * @designToken gridpattern.grid.color
         */
        color?: string;
        /**
         * Size of a cell
         *
         * @designToken gridpattern.grid.size
         */
        size?: string;
    }
    interface Fade {
        /**
         * Color the grid fades into at the edges
         *
         * @designToken gridpattern.fade.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface GridpatternDesignTokens extends DesignTokens<GridpatternDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: GridpatternTokenSections.Root;
    /**
     * Used to pass tokens of the grid section
     */
    grid?: GridpatternTokenSections.Grid;
    /**
     * Used to pass tokens of the fade section
     */
    fade?: GridpatternTokenSections.Fade;
}
