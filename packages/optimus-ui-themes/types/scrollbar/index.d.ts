/**
 *
 * Scrollbar Design Tokens
 *
 * @module scrollbar
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace ScrollbarTokenSections {
    interface Thumb {
        /**
         * Background of the thumb
         *
         * @designToken scrollbar.thumb.background
         */
        background?: string;
        /**
         * Background of the thumb on hover and while dragging
         *
         * @designToken scrollbar.thumb.hoverBackground
         */
        hoverBackground?: string;
        /**
         * Border radius of the thumb
         *
         * @designToken scrollbar.thumb.borderRadius
         */
        borderRadius?: string;
    }

    interface Track {
        /**
         * Thickness of the track and thumb
         *
         * @designToken scrollbar.track.width
         */
        width?: string;
    }
}

/**
 * Design Tokens
 */
export interface ScrollbarDesignTokens extends DesignTokens<ScrollbarDesignTokens> {
    /**
     * Used to pass tokens of the thumb section
     */
    thumb?: ScrollbarTokenSections.Thumb;
    /**
     * Used to pass tokens of the track section
     */
    track?: ScrollbarTokenSections.Track;
}
