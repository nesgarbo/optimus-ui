/**
 *
 * Lamp Design Tokens
 *
 * @module lamp
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace LampTokenSections {
    interface Root {
        /**
         * Background of the element, the cone blends into it
         *
         * @designToken lamp.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken lamp.color
         */
        color?: string;
    }
    interface Light {
        /**
         * Color of the light
         *
         * @designToken lamp.light.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface LampDesignTokens extends DesignTokens<LampDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: LampTokenSections.Root;
    /**
     * Used to pass tokens of the light section
     */
    light?: LampTokenSections.Light;
}
