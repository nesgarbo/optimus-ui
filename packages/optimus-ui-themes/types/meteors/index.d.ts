/**
 *
 * Meteors Design Tokens
 *
 * @module meteors
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace MeteorsTokenSections {
    interface Root {
        /**
         * Background of the element
         *
         * @designToken meteors.background
         */
        background?: string;
    }
    interface Meteor {
        /**
         * Color of the meteors and their tails
         *
         * @designToken meteors.meteor.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface MeteorsDesignTokens extends DesignTokens<MeteorsDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: MeteorsTokenSections.Root;
    /**
     * Used to pass tokens of the meteor section
     */
    meteor?: MeteorsTokenSections.Meteor;
}
