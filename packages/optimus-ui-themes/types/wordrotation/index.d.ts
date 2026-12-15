/**
 *
 * WordRotation Design Tokens
 *
 * @module wordrotation
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace WordRotationTokenSections {
    interface Root {
        /**
         * Text color. Defaults to the inherited color.
         *
         * @designToken wordRotation.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface WordRotationDesignTokens extends DesignTokens<WordRotationDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: WordRotationTokenSections.Root;
}
