/**
 *
 * Electric Border Design Tokens
 *
 * @module electricborder
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace ElectricBorderTokenSections {
    interface Root {
        /**
         * Border and glow color
         *
         * @designToken electricBorder.color
         */
        color?: string;
        /**
         * Border width
         *
         * @designToken electricBorder.borderWidth
         */
        borderWidth?: string;
    }
}

/**
 * Design Tokens
 */
export interface ElectricBorderDesignTokens extends DesignTokens<ElectricBorderDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: ElectricBorderTokenSections.Root;
}
