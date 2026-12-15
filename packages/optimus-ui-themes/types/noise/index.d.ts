/**
 *
 * Noise Design Tokens
 *
 * @module noise
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace NoiseTokenSections {
    interface Grain {
        /**
         * Color of the grain
         *
         * @designToken noise.grain.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface NoiseDesignTokens extends DesignTokens<NoiseDesignTokens> {
    /**
     * Used to pass tokens of the grain section
     */
    grain?: NoiseTokenSections.Grain;
}
