/**
 *
 * NeonUnderline Design Tokens
 *
 * @module neonunderline
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace NeonUnderlineTokenSections {
    interface Line {
        /**
         * Color at the center of the line
         *
         * @designToken neonUnderline.line.middle
         */
        middle?: string;
        /**
         * Color toward the ends of the line
         *
         * @designToken neonUnderline.line.side
         */
        side?: string;
    }
}

/**
 * Design Tokens
 */
export interface NeonUnderlineDesignTokens extends DesignTokens<NeonUnderlineDesignTokens> {
    /**
     * Used to pass tokens of the line section
     */
    line?: NeonUnderlineTokenSections.Line;
}
