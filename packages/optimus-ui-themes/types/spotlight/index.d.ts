/**
 *
 * Spotlight Design Tokens
 *
 * @module spotlight
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace SpotlightTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken spotlight.background
         */
        background?: string;
    }
    interface Light {
        /**
         * Color of the light
         *
         * @designToken spotlight.light.color
         */
        color?: string;
        /**
         * Peak opacity of the light, 0 to 1
         *
         * @designToken spotlight.light.opacity
         */
        opacity?: string;
        /**
         * Duration of the entrance animation
         *
         * @designToken spotlight.light.duration
         */
        duration?: string;
    }
}

/**
 * Design Tokens
 */
export interface SpotlightDesignTokens extends DesignTokens<SpotlightDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: SpotlightTokenSections.Root;
    /**
     * Used to pass tokens of the light section
     */
    light?: SpotlightTokenSections.Light;
}
