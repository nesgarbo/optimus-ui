/**
 *
 * AnimatedTimeline Design Tokens
 *
 * @module animatedtimeline
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace AnimatedTimelineTokenSections {
    interface Root {
        /**
         * Vertical gap between entries
         *
         * @designToken animatedtimeline.gap
         */
        gap?: string;
        /**
         * Offset from the top where entry titles stick
         *
         * @designToken animatedtimeline.stickyTop
         */
        stickyTop?: string;
    }

    interface Gradient {
        /**
         * Fill color at the head of the line
         *
         * @designToken animatedtimeline.gradient.start
         */
        start?: string;
        /**
         * Fill color at the tail of the line
         *
         * @designToken animatedtimeline.gradient.end
         */
        end?: string;
    }

    interface Path {
        /**
         * Color of the unfilled line
         *
         * @designToken animatedtimeline.path.color
         */
        color?: string;
    }

    interface Circle {
        /**
         * Background of the entry marker
         *
         * @designToken animatedtimeline.circle.background
         */
        background?: string;
    }

    interface Title {
        /**
         * Font size of the entry title
         *
         * @designToken animatedtimeline.title.fontSize
         */
        fontSize?: string;
        /**
         * Font weight of the entry title
         *
         * @designToken animatedtimeline.title.fontWeight
         */
        fontWeight?: string;
    }
}

/**
 * Design Tokens
 */
export interface AnimatedTimelineDesignTokens extends DesignTokens<AnimatedTimelineDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: AnimatedTimelineTokenSections.Root;
    /**
     * Used to pass tokens of the gradient section
     */
    gradient?: AnimatedTimelineTokenSections.Gradient;
    /**
     * Used to pass tokens of the path section
     */
    path?: AnimatedTimelineTokenSections.Path;
    /**
     * Used to pass tokens of the circle section
     */
    circle?: AnimatedTimelineTokenSections.Circle;
    /**
     * Used to pass tokens of the title section
     */
    title?: AnimatedTimelineTokenSections.Title;
}
