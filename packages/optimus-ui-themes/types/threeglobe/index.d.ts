/**
 *
 * Three Globe Design Tokens
 *
 * @module threeglobe
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace ThreeGlobeTokenSections {
    interface Root {
        /**
         * Color of the sphere
         *
         * @designToken threeGlobe.globeColor
         */
        globeColor?: string;
        /**
         * Color of the land dots
         *
         * @designToken threeGlobe.landColor
         */
        landColor?: string;
        /**
         * Color of the atmosphere glow
         *
         * @designToken threeGlobe.atmosphereColor
         */
        atmosphereColor?: string;
        /**
         * Tint added to the lit side of the sphere
         *
         * @designToken threeGlobe.lightColor
         */
        lightColor?: string;
    }

    interface Arcs {
        /**
         * First arc and ring color
         *
         * @designToken threeGlobe.arcs.first
         */
        first?: string;
        /**
         * Second arc and ring color
         *
         * @designToken threeGlobe.arcs.second
         */
        second?: string;
        /**
         * Third arc and ring color
         *
         * @designToken threeGlobe.arcs.third
         */
        third?: string;
    }
}

/**
 * Design Tokens
 */
export interface ThreeGlobeDesignTokens extends DesignTokens<ThreeGlobeDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: ThreeGlobeTokenSections.Root;
    /**
     * Used to pass tokens of the arcs section
     */
    arcs?: ThreeGlobeTokenSections.Arcs;
}
