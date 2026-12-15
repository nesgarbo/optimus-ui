/**
 *
 * Ripple Design Tokens
 *
 * @module rippleeffect
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace RippleEffectTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken rippleeffect.background
         */
        background?: string;
    }
    interface Ring {
        /**
         * Fill color of the rings
         *
         * @designToken rippleeffect.ring.background
         */
        background?: string;
        /**
         * Border color of the rings
         *
         * @designToken rippleeffect.ring.border
         */
        border?: string;
        /**
         * Duration of one pulse
         *
         * @designToken rippleeffect.ring.duration
         */
        duration?: string;
    }
}

/**
 * Design Tokens
 */
export interface RippleEffectDesignTokens extends DesignTokens<RippleEffectDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: RippleEffectTokenSections.Root;
    /**
     * Used to pass tokens of the ring section
     */
    ring?: RippleEffectTokenSections.Ring;
}
