/**
 *
 * GradientText Design Tokens
 *
 * @module gradienttext
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace GradientTextTokenSections {
    interface Colors {
        /**
         * First gradient color
         *
         * @designToken gradientText.colors.first
         */
        first?: string;
        /**
         * Second gradient color
         *
         * @designToken gradientText.colors.second
         */
        second?: string;
        /**
         * Third gradient color
         *
         * @designToken gradientText.colors.third
         */
        third?: string;
    }
}

/**
 * Design Tokens
 */
export interface GradientTextDesignTokens extends DesignTokens<GradientTextDesignTokens> {
    /**
     * Used to pass tokens of the colors section
     */
    colors?: GradientTextTokenSections.Colors;
}
