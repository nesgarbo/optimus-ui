/**
 *
 * TracingBeam Design Tokens
 *
 * @module tracingbeam
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace TracingBeamTokenSections {
    interface Gradient {
        /**
         * Beam color at the top
         *
         * @designToken tracingbeam.gradient.top
         */
        top?: string;
        /**
         * Beam color in the middle
         *
         * @designToken tracingbeam.gradient.middle
         */
        middle?: string;
        /**
         * Beam color at the bottom
         *
         * @designToken tracingbeam.gradient.bottom
         */
        bottom?: string;
    }

    interface Rail {
        /**
         * Color of the unlit rail
         *
         * @designToken tracingbeam.rail.color
         */
        color?: string;
    }

    interface Dot {
        /**
         * Background of the dot
         *
         * @designToken tracingbeam.dot.background
         */
        background?: string;
        /**
         * Color the dot core takes once the beam starts
         *
         * @designToken tracingbeam.dot.activeBackground
         */
        activeBackground?: string;
        /**
         * Shadow of the dot
         *
         * @designToken tracingbeam.dot.shadow
         */
        shadow?: string;
    }
}

/**
 * Design Tokens
 */
export interface TracingBeamDesignTokens extends DesignTokens<TracingBeamDesignTokens> {
    /**
     * Used to pass tokens of the gradient section
     */
    gradient?: TracingBeamTokenSections.Gradient;
    /**
     * Used to pass tokens of the rail section
     */
    rail?: TracingBeamTokenSections.Rail;
    /**
     * Used to pass tokens of the dot section
     */
    dot?: TracingBeamTokenSections.Dot;
}
