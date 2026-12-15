/**
 *
 * Vortex Design Tokens
 *
 * @module vortex
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace VortexTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken vortex.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken vortex.color
         */
        color?: string;
    }

    interface Waves {
        /**
         * Blur of the waves
         *
         * @designToken vortex.waves.blur
         */
        blur?: string;
        /**
         * Stroke width of the waves
         *
         * @designToken vortex.waves.stroke
         */
        stroke?: string;
        /**
         * Start color of the first gradient
         *
         * @designToken vortex.waves.firstStart
         */
        firstStart?: string;
        /**
         * End color of the first gradient
         *
         * @designToken vortex.waves.firstEnd
         */
        firstEnd?: string;
        /**
         * Start color of the second gradient
         *
         * @designToken vortex.waves.secondStart
         */
        secondStart?: string;
        /**
         * End color of the second gradient
         *
         * @designToken vortex.waves.secondEnd
         */
        secondEnd?: string;
    }

    interface Animation {
        /**
         * Duration of one wave rotation
         *
         * @designToken vortex.animation.duration
         */
        duration?: string;
    }
}

/**
 * Design Tokens
 */
export interface VortexDesignTokens extends DesignTokens<VortexDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: VortexTokenSections.Root;
    /**
     * Used to pass tokens of the waves section
     */
    waves?: VortexTokenSections.Waves;
    /**
     * Used to pass tokens of the animation section
     */
    animation?: VortexTokenSections.Animation;
}
