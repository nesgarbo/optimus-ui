/**
 *
 * Shine Border Design Tokens
 *
 * @module shineborder
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace ShineBorderTokenSections {
    interface Root {
        /**
         * Corner radius of the element
         *
         * @designToken shineBorder.borderRadius
         */
        borderRadius?: string;
        /**
         * Static border color under the shine
         *
         * @designToken shineBorder.borderColor
         */
        borderColor?: string;
        /**
         * Border thickness
         *
         * @designToken shineBorder.borderWidth
         */
        borderWidth?: string;
        /**
         * Duration of one turn
         *
         * @designToken shineBorder.duration
         */
        duration?: string;
    }

    interface Gradient {
        /**
         * First gradient color
         *
         * @designToken shineBorder.gradient.from
         */
        from?: string;
        /**
         * Middle gradient color
         *
         * @designToken shineBorder.gradient.middle
         */
        middle?: string;
        /**
         * Last gradient color
         *
         * @designToken shineBorder.gradient.to
         */
        to?: string;
    }
}

/**
 * Design Tokens
 */
export interface ShineBorderDesignTokens extends DesignTokens<ShineBorderDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: ShineBorderTokenSections.Root;
    /**
     * Used to pass tokens of the gradient section
     */
    gradient?: ShineBorderTokenSections.Gradient;
}
