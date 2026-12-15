/**
 *
 * Faulty Terminal Design Tokens
 *
 * @module faultyterminal
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace FaultyTerminalTokenSections {
    interface Root {
        /**
         * Background of the screen
         *
         * @designToken faultyTerminal.background
         */
        background?: string;
        /**
         * Color of the projected content
         *
         * @designToken faultyTerminal.color
         */
        color?: string;
    }

    interface Screen {
        /**
         * Color of the digits
         *
         * @designToken faultyTerminal.screen.tint
         */
        tint?: string;
    }
}

/**
 * Design Tokens
 */
export interface FaultyTerminalDesignTokens extends DesignTokens<FaultyTerminalDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: FaultyTerminalTokenSections.Root;
    /**
     * Used to pass tokens of the screen section
     */
    screen?: FaultyTerminalTokenSections.Screen;
}
