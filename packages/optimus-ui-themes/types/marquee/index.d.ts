/**
 *
 * Marquee Design Tokens
 *
 * @module marquee
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace MarqueeTokenSections {
    interface Root {
        /**
         * Gap between items
         *
         * @designToken marquee.gap
         */
        gap?: string;
    }

    interface Fade {
        /**
         * Length of the faded edges, along the scroll axis
         *
         * @designToken marquee.fade.size
         */
        size?: string;
    }
}

/**
 * Design Tokens
 */
export interface MarqueeDesignTokens extends DesignTokens<MarqueeDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: MarqueeTokenSections.Root;
    /**
     * Used to pass tokens of the fade section
     */
    fade?: MarqueeTokenSections.Fade;
}
