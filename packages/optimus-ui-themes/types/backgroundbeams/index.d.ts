/**
 *
 * Background Beams Design Tokens
 *
 * @module backgroundbeams
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace BackgroundBeamsTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken backgroundbeams.background
         */
        background?: string;
    }
    interface Beam {
        /**
         * Color of the base lines
         *
         * @designToken backgroundbeams.beam.color
         */
        color?: string;
    }
    interface Pulse {
        /**
         * Transparent start color of the light pulses
         *
         * @designToken backgroundbeams.pulse.first
         */
        first?: string;
        /**
         * Middle color of the light pulses
         *
         * @designToken backgroundbeams.pulse.second
         */
        second?: string;
        /**
         * End color of the light pulses
         *
         * @designToken backgroundbeams.pulse.third
         */
        third?: string;
    }
}

/**
 * Design Tokens
 */
export interface BackgroundBeamsDesignTokens extends DesignTokens<BackgroundBeamsDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: BackgroundBeamsTokenSections.Root;
    /**
     * Used to pass tokens of the beam section
     */
    beam?: BackgroundBeamsTokenSections.Beam;
    /**
     * Used to pass tokens of the pulse section
     */
    pulse?: BackgroundBeamsTokenSections.Pulse;
}
