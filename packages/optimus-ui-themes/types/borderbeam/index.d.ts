/**
 *
 * Border Beam Design Tokens
 *
 * @module borderbeam
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace BorderBeamTokenSections {
    interface Root {
        /**
         * Corner radius of the element
         *
         * @designToken borderBeam.borderRadius
         */
        borderRadius?: string;
        /**
         * Static border color under the beam
         *
         * @designToken borderBeam.borderColor
         */
        borderColor?: string;
        /**
         * Duration of one lap
         *
         * @designToken borderBeam.duration
         */
        duration?: string;
        /**
         * Size of the beam box
         *
         * @designToken borderBeam.size
         */
        size?: string;
    }

    interface Gradient {
        /**
         * Beam gradient start color
         *
         * @designToken borderBeam.gradient.from
         */
        from?: string;
        /**
         * Beam gradient end color
         *
         * @designToken borderBeam.gradient.to
         */
        to?: string;
    }
}

/**
 * Design Tokens
 */
export interface BorderBeamDesignTokens extends DesignTokens<BorderBeamDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: BorderBeamTokenSections.Root;
    /**
     * Used to pass tokens of the gradient section
     */
    gradient?: BorderBeamTokenSections.Gradient;
}
