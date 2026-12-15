/**
 *
 * Silk Design Tokens
 *
 * @module silk
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace SilkTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken silk.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken silk.color
         */
        color?: string;
    }

    interface Fabric {
        /**
         * Color of the fabric
         *
         * @designToken silk.fabric.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface SilkDesignTokens extends DesignTokens<SilkDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: SilkTokenSections.Root;
    /**
     * Used to pass tokens of the fabric section
     */
    fabric?: SilkTokenSections.Fabric;
}
