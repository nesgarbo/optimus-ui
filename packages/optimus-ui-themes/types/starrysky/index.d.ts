/**
 *
 * Starry Sky Design Tokens
 *
 * @module starrysky
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace StarrySkyTokenSections {
    interface Root {
        /**
         * Color of the projected content
         *
         * @designToken starrysky.color
         */
        color?: string;
    }
    interface Sky {
        /**
         * Color of the sky gradient at the top
         *
         * @designToken starrysky.sky.top
         */
        top?: string;
        /**
         * Color of the sky gradient at the horizon
         *
         * @designToken starrysky.sky.bottom
         */
        bottom?: string;
    }
    interface Star {
        /**
         * Color of the stars
         *
         * @designToken starrysky.star.color
         */
        color?: string;
    }
    interface Shootingstar {
        /**
         * Color of the head of a shooting star
         *
         * @designToken starrysky.shootingstar.head
         */
        head?: string;
        /**
         * Color of the trail of a shooting star
         *
         * @designToken starrysky.shootingstar.trail
         */
        trail?: string;
    }
}

/**
 * Design Tokens
 */
export interface StarrySkyDesignTokens extends DesignTokens<StarrySkyDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: StarrySkyTokenSections.Root;
    /**
     * Used to pass tokens of the sky section
     */
    sky?: StarrySkyTokenSections.Sky;
    /**
     * Used to pass tokens of the star section
     */
    star?: StarrySkyTokenSections.Star;
    /**
     * Used to pass tokens of the shootingstar section
     */
    shootingstar?: StarrySkyTokenSections.Shootingstar;
}
