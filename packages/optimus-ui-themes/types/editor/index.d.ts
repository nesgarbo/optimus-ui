/**
 *
 * Editor Design Tokens
 *
 * @module editor
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace EditorTokenSections {
    interface Root {
        /**
         * Background of root
         *
         * @designToken editor.background
         */
        background?: string;
        /**
         * Color of root
         *
         * @designToken editor.color
         */
        color?: string;
        /**
         * Border color of root, also used for the toolbar separator, table cells and horizontal rules
         *
         * @designToken editor.border.color
         */
        borderColor?: string;
        /**
         * Border radius of root, overlays, code blocks, images and chips
         *
         * @designToken editor.border.radius
         */
        borderRadius?: string;
        /**
         * Transition duration of root
         *
         * @designToken editor.transition.duration
         */
        transitionDuration?: string;
        /**
         * Opacity of the disabled editor and of disabled toolbar items
         *
         * @designToken editor.disabled.opacity
         */
        disabledOpacity?: string;
    }
    interface Toolbar {
        /**
         * Background of the toolbar
         *
         * @designToken editor.toolbar.background
         */
        background?: string;
    }
    interface Content {
        /**
         * Padding of the editable region
         *
         * @designToken editor.content.padding
         */
        padding?: string;
    }
    interface Heading {
        /**
         * Color of headings inside the content
         *
         * @designToken editor.heading.color
         */
        color?: string;
    }
    interface Muted {
        /**
         * Color of placeholders, toolbar icons and low-emphasis elements
         *
         * @designToken editor.muted.color
         */
        color?: string;
    }
    interface Emphasis {
        /**
         * Background of code blocks, blockquotes, active toolbar items and table headers
         *
         * @designToken editor.emphasis.background
         */
        background?: string;
        /**
         * Color of emphasized elements, such as a hovered toolbar item
         *
         * @designToken editor.emphasis.color
         */
        color?: string;
    }
    interface Highlight {
        /**
         * Background of mention chips and highlighted elements
         *
         * @designToken editor.highlight.background
         */
        background?: string;
        /**
         * Color of text inside highlighted elements
         *
         * @designToken editor.highlight.color
         */
        color?: string;
    }
    interface Accent {
        /**
         * Accent color for links, active cell outlines, blockquote borders, drop indicators,
         * checkboxes and mention markers
         *
         * @designToken editor.accent.color
         */
        color?: string;
        /**
         * Contrast color paired with the accent, such as the checkbox checkmark
         *
         * @designToken editor.accent.contrast.color
         */
        contrastColor?: string;
    }
    interface Danger {
        /**
         * Color of destructive actions such as delete operations
         *
         * @designToken editor.danger.color
         */
        color?: string;
    }
    interface Selection {
        /**
         * Background of the text selection and of the preserved selection highlight
         *
         * @designToken editor.selection.background
         */
        background?: string;
        /**
         * Color of selected text
         *
         * @designToken editor.selection.color
         */
        color?: string;
    }
    interface Overlay {
        /**
         * Background of popover menus, context toolbars and overlay panels
         *
         * @designToken editor.overlay.background
         */
        background?: string;
        /**
         * Box shadow of popover menus, context toolbars and overlay panels
         *
         * @designToken editor.overlay.shadow
         */
        shadow?: string;
    }
    interface Code {
        /**
         * Font family of inline code and code blocks
         *
         * @designToken editor.code.font.family
         */
        fontFamily?: string;
    }
    interface Focus {
        /**
         * Width of the focus ring
         *
         * @designToken editor.focus.ring.width
         */
        ringWidth?: string;
        /**
         * Style of the focus ring
         *
         * @designToken editor.focus.ring.style
         */
        ringStyle?: string;
        /**
         * Color of the focus ring
         *
         * @designToken editor.focus.ring.color
         */
        ringColor?: string;
        /**
         * Offset of the focus ring
         *
         * @designToken editor.focus.ring.offset
         */
        ringOffset?: string;
    }

    type ColorScheme = CS<EditorDesignTokens>;
    type CSS = ExtendedCSS;
    type Extend = ExtendedTokens;
}

/**
 * Design Tokens
 */
export interface EditorDesignTokens extends ExtendedCSS, DesignTokens<EditorDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: EditorTokenSections.Root;
    /**
     * Used to pass tokens of the toolbar section
     */
    toolbar?: EditorTokenSections.Toolbar;
    /**
     * Used to pass tokens of the content section
     */
    content?: EditorTokenSections.Content;
    /**
     * Used to pass tokens of the heading section
     */
    heading?: EditorTokenSections.Heading;
    /**
     * Used to pass tokens of the muted section
     */
    muted?: EditorTokenSections.Muted;
    /**
     * Used to pass tokens of the emphasis section
     */
    emphasis?: EditorTokenSections.Emphasis;
    /**
     * Used to pass tokens of the highlight section
     */
    highlight?: EditorTokenSections.Highlight;
    /**
     * Used to pass tokens of the accent section
     */
    accent?: EditorTokenSections.Accent;
    /**
     * Used to pass tokens of the danger section
     */
    danger?: EditorTokenSections.Danger;
    /**
     * Used to pass tokens of the selection section
     */
    selection?: EditorTokenSections.Selection;
    /**
     * Used to pass tokens of the overlay section
     */
    overlay?: EditorTokenSections.Overlay;
    /**
     * Used to pass tokens of the code section
     */
    code?: EditorTokenSections.Code;
    /**
     * Used to pass tokens of the focus section
     */
    focus?: EditorTokenSections.Focus;
    /**
     * Used to pass tokens of the color scheme section
     */
    colorScheme?: CS<EditorDesignTokens>;
}
