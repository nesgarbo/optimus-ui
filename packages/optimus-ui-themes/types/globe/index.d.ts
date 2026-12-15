/**
 *
 * Globe Design Tokens
 *
 * @module globe
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace GlobeTokenSections {
    interface Root {
        /**
         * Color of the sphere
         *
         * @designToken globe.baseColor
         */
        baseColor?: string;
        /**
         * Color of the land dots
         *
         * @designToken globe.dotColor
         */
        dotColor?: string;
        /**
         * Color of the markers
         *
         * @designToken globe.markerColor
         */
        markerColor?: string;
        /**
         * Color of the halo behind the sphere
         *
         * @designToken globe.glowColor
         */
        glowColor?: string;
    }
}

/**
 * Design Tokens
 */
export interface GlobeDesignTokens extends DesignTokens<GlobeDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: GlobeTokenSections.Root;
}
