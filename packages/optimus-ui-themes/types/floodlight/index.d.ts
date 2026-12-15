/**
 *
 * Floodlight Design Tokens
 *
 * @module floodlight
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace FloodlightTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken floodlight.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken floodlight.color
         */
        color?: string;
    }

    interface Beams {
        /**
         * CSS background of the main beam
         *
         * @designToken floodlight.beams.first
         */
        first?: string;
        /**
         * CSS background of the first small beam
         *
         * @designToken floodlight.beams.second
         */
        second?: string;
        /**
         * CSS background of the second small beam
         *
         * @designToken floodlight.beams.third
         */
        third?: string;
        /**
         * Width of the main beam
         *
         * @designToken floodlight.beams.width
         */
        width?: string;
        /**
         * Rotation of the beams
         *
         * @designToken floodlight.beams.rotation
         */
        rotation?: string;
    }

    interface Animation {
        /**
         * Duration of the sweep
         *
         * @designToken floodlight.animation.duration
         */
        duration?: string;
    }
}

/**
 * Design Tokens
 */
export interface FloodlightDesignTokens extends DesignTokens<FloodlightDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: FloodlightTokenSections.Root;
    /**
     * Used to pass tokens of the beams section
     */
    beams?: FloodlightTokenSections.Beams;
    /**
     * Used to pass tokens of the animation section
     */
    animation?: FloodlightTokenSections.Animation;
}
