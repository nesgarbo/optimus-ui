/**
 *
 * NumberTicker Design Tokens
 *
 * @module numberticker
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace NumberTickerTokenSections {
    interface Root {
        /**
         * Text color. Defaults to the inherited color.
         *
         * @designToken numberTicker.color
         */
        color?: string;
    }
}

/**
 * Design Tokens
 */
export interface NumberTickerDesignTokens extends DesignTokens<NumberTickerDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: NumberTickerTokenSections.Root;
}
