/**
 *
 * Light Rays Design Tokens
 *
 * @module lightrays
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace LightRaysTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken lightRays.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken lightRays.color
         */
        color?: string;
    }

    interface Rays {
        /**
         * Color of the rays
         *
         * @designToken lightRays.rays.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface LightRaysDesignTokens extends DesignTokens<LightRaysDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: LightRaysTokenSections.Root;
    /**
     * Used to pass tokens of the rays section
     */
    rays?: LightRaysTokenSections.Rays;
}
