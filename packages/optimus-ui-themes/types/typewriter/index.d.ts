/**
 *
 * Typewriter Design Tokens
 *
 * @module typewriter
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace TypewriterTokenSections {
    interface Cursor {
        /**
         * Color of the cursor. Defaults to the text color.
         *
         * @designToken typewriter.cursor.color
         */
        color?: string;
        /**
         * Width of the cursor
         *
         * @designToken typewriter.cursor.width
         */
        width?: string;
    }
}

/**
 * Design Tokens
 */
export interface TypewriterDesignTokens extends DesignTokens<TypewriterDesignTokens> {
    /**
     * Used to pass tokens of the cursor section
     */
    cursor?: TypewriterTokenSections.Cursor;
}
