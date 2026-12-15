/**
 *
 * Halo Design Tokens
 *
 * @module halo
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace HaloTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken halo.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken halo.color
         */
        color?: string;
    }
    interface Glow {
        /**
         * First color of the glow gradient
         *
         * @designToken halo.glow.first
         */
        first?: string;
        /**
         * Second color of the glow gradient
         *
         * @designToken halo.glow.second
         */
        second?: string;
        /**
         * Third color of the glow gradient
         *
         * @designToken halo.glow.third
         */
        third?: string;
    }
    interface Shadow {
        /**
         * Color of the upper left glow shadow
         *
         * @designToken halo.shadow.first
         */
        first?: string;
        /**
         * Color of the centered glow shadow
         *
         * @designToken halo.shadow.second
         */
        second?: string;
        /**
         * Color of the lower right glow shadow
         *
         * @designToken halo.shadow.third
         */
        third?: string;
    }
}

/**
 * Design Tokens
 */
export interface HaloDesignTokens extends DesignTokens<HaloDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: HaloTokenSections.Root;
    /**
     * Used to pass tokens of the glow section
     */
    glow?: HaloTokenSections.Glow;
    /**
     * Used to pass tokens of the shadow section
     */
    shadow?: HaloTokenSections.Shadow;
}
