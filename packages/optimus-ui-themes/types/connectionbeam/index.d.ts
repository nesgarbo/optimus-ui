/**
 *
 * Connection Beam Design Tokens
 *
 * @module connectionbeam
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace ConnectionBeamTokenSections {
    interface Root {
        /**
         * Color of the static path
         *
         * @designToken connectionBeam.pathColor
         */
        pathColor?: string;
        /**
         * Opacity of the static path
         *
         * @designToken connectionBeam.pathOpacity
         */
        pathOpacity?: string;
    }

    interface Gradient {
        /**
         * Gradient start color
         *
         * @designToken connectionBeam.gradient.start
         */
        start?: string;
        /**
         * Gradient end color
         *
         * @designToken connectionBeam.gradient.stop
         */
        stop?: string;
    }
}

/**
 * Design Tokens
 */
export interface ConnectionBeamDesignTokens extends DesignTokens<ConnectionBeamDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: ConnectionBeamTokenSections.Root;
    /**
     * Used to pass tokens of the gradient section
     */
    gradient?: ConnectionBeamTokenSections.Gradient;
}
