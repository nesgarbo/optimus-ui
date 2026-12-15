/**
 *
 * ThemeToggle Design Tokens
 *
 * @module themetoggle
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace ThemeToggleTokenSections {
    interface Root {
        /**
         * Width and height of the button
         *
         * @designToken themetoggle.size
         */
        size?: string;
        /**
         * Background of the button on hover
         *
         * @designToken themetoggle.hoverBackground
         */
        hoverBackground?: string;
    }

    interface FocusRing {
        /**
         * Color of the focus outline
         *
         * @designToken themetoggle.focusRing.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface ThemeToggleDesignTokens extends DesignTokens<ThemeToggleDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: ThemeToggleTokenSections.Root;
    /**
     * Used to pass tokens of the focusRing section
     */
    focusRing?: ThemeToggleTokenSections.FocusRing;
}
