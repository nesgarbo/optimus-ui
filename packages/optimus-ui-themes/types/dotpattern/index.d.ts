/**
 *
 * Dot Pattern Design Tokens
 *
 * @module dotpattern
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace DotpatternTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken dotpattern.background
         */
        background?: string;
    }
    interface Dot {
        /**
         * Color of the dots
         *
         * @designToken dotpattern.dot.color
         */
        color?: string;
        /**
         * Distance between dots
         *
         * @designToken dotpattern.dot.gap
         */
        gap?: string;
        /**
         * Radius of a dot
         *
         * @designToken dotpattern.dot.radius
         */
        radius?: string;
    }
    interface Fade {
        /**
         * Radius of the central area where dots are visible
         *
         * @designToken dotpattern.fade.radius
         */
        radius?: string;
    }
}

/**
 * Design Tokens
 */
export interface DotpatternDesignTokens extends DesignTokens<DotpatternDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: DotpatternTokenSections.Root;
    /**
     * Used to pass tokens of the dot section
     */
    dot?: DotpatternTokenSections.Dot;
    /**
     * Used to pass tokens of the fade section
     */
    fade?: DotpatternTokenSections.Fade;
}
