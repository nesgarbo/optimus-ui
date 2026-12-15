/**
 *
 * Fade Design Tokens
 *
 * @module fade
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace FadeTokenSections {
    interface Root {
        /**
         * Transition duration
         *
         * @designToken fade.duration
         */
        duration?: string;
        /**
         * Transition timing function
         *
         * @designToken fade.easing
         */
        easing?: string;
    }
}

/**
 * Design Tokens
 */
export interface FadeDesignTokens extends DesignTokens<FadeDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: FadeTokenSections.Root;
}
