/**
 *
 * Lava Lamp Design Tokens
 *
 * @module lavalamp
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace LavaLampTokenSections {
    interface Root {
        /**
         * Background of the stage the effect is drawn on
         *
         * @designToken lavaLamp.background
         */
        background?: string;
    }

    interface Balls {
        /**
         * Color of the balls
         *
         * @designToken lavaLamp.balls.color
         */
        color?: string;
    }

    interface Cursor {
        /**
         * Color of the ball that follows the pointer
         *
         * @designToken lavaLamp.cursor.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface LavaLampDesignTokens extends DesignTokens<LavaLampDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: LavaLampTokenSections.Root;
    /**
     * Used to pass tokens of the balls section
     */
    balls?: LavaLampTokenSections.Balls;
    /**
     * Used to pass tokens of the cursor section
     */
    cursor?: LavaLampTokenSections.Cursor;
}
