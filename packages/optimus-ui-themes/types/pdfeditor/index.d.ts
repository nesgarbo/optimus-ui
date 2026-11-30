/**
 *
 * PdfEditor Design Tokens
 *
 * @module pdfeditor
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace PdfEditorTokenSections {
    interface Root {
        /**
         * Background of root
         *
         * @designToken pdfeditor.background
         */
        background?: string;
        /**
         * Color of root
         *
         * @designToken pdfeditor.color
         */
        color?: string;
        /**
         * Border color of root and its dividers
         *
         * @designToken pdfeditor.border.color
         */
        borderColor?: string;
        /**
         * Border radius of root
         *
         * @designToken pdfeditor.border.radius
         */
        borderRadius?: string;
        /**
         * Height of root
         *
         * @designToken pdfeditor.height
         */
        height?: string;
    }

    interface Toolbar {
        /**
         * Background of the toolbar
         *
         * @designToken pdfeditor.toolbar.background
         */
        background?: string;
        /**
         * Gap between the controls of the toolbar
         *
         * @designToken pdfeditor.toolbar.gap
         */
        gap?: string;
        /**
         * Padding of the toolbar
         *
         * @designToken pdfeditor.toolbar.padding
         */
        padding?: string;
        /**
         * Color of the page number and of the other readouts of the toolbar
         *
         * @designToken pdfeditor.toolbar.status.color
         */
        statusColor?: string;
        /**
         * Font size of the readouts of the toolbar
         *
         * @designToken pdfeditor.toolbar.status.font.size
         */
        statusFontSize?: string;
    }

    interface Sidebar {
        /**
         * Width of the sidebar of thumbnails
         *
         * @designToken pdfeditor.sidebar.width
         */
        width?: string;
        /**
         * Background of the sidebar
         *
         * @designToken pdfeditor.sidebar.background
         */
        background?: string;
        /**
         * Padding of the sidebar
         *
         * @designToken pdfeditor.sidebar.padding
         */
        padding?: string;
        /**
         * Gap between the thumbnails
         *
         * @designToken pdfeditor.sidebar.gap
         */
        gap?: string;
    }

    interface Thumbnail {
        /**
         * Padding of a thumbnail
         *
         * @designToken pdfeditor.thumbnail.padding
         */
        padding?: string;
        /**
         * Gap between the picture of a thumbnail and its number
         *
         * @designToken pdfeditor.thumbnail.gap
         */
        gap?: string;
        /**
         * Border radius of a thumbnail
         *
         * @designToken pdfeditor.thumbnail.border.radius
         */
        borderRadius?: string;
        /**
         * Border color of a thumbnail
         *
         * @designToken pdfeditor.thumbnail.border.color
         */
        borderColor?: string;
        /**
         * Background of a thumbnail on hover
         *
         * @designToken pdfeditor.thumbnail.hover.background
         */
        hoverBackground?: string;
        /**
         * Background of the thumbnail of the page that is shown
         *
         * @designToken pdfeditor.thumbnail.active.background
         */
        activeBackground?: string;
        /**
         * Border color of the thumbnail of the page that is shown
         *
         * @designToken pdfeditor.thumbnail.active.border.color
         */
        activeBorderColor?: string;
        /**
         * Color of the number of a thumbnail
         *
         * @designToken pdfeditor.thumbnail.color
         */
        color?: string;
        /**
         * Color of the number of the thumbnail of the page that is shown
         *
         * @designToken pdfeditor.thumbnail.active.color
         */
        activeColor?: string;
        /**
         * Font size of the number of a thumbnail
         *
         * @designToken pdfeditor.thumbnail.font.size
         */
        fontSize?: string;
        /**
         * Shadow of the picture of a thumbnail
         *
         * @designToken pdfeditor.thumbnail.shadow
         */
        shadow?: string;
    }

    interface Stage {
        /**
         * Background around the page
         *
         * @designToken pdfeditor.stage.background
         */
        background?: string;
        /**
         * Padding around the page
         *
         * @designToken pdfeditor.stage.padding
         */
        padding?: string;
    }

    interface Page {
        /**
         * Background of the page: the paper, which is white whatever the theme
         *
         * @designToken pdfeditor.page.background
         */
        background?: string;
        /**
         * Shadow of the page
         *
         * @designToken pdfeditor.page.shadow
         */
        shadow?: string;
        /**
         * Border radius of the page
         *
         * @designToken pdfeditor.page.border.radius
         */
        borderRadius?: string;
    }

    interface Selection {
        /**
         * Color of the frame of the selected annotation and of the focus rings
         *
         * @designToken pdfeditor.selection.color
         */
        color?: string;
        /**
         * Tint inside the frame of the selected annotation
         *
         * @designToken pdfeditor.selection.background
         */
        background?: string;
        /**
         * Border width of the frame of the selected annotation
         *
         * @designToken pdfeditor.selection.border.width
         */
        borderWidth?: string;
    }

    interface Handle {
        /**
         * Size of a handle of the selected annotation
         *
         * @designToken pdfeditor.handle.size
         */
        size?: string;
        /**
         * Background of a handle
         *
         * @designToken pdfeditor.handle.background
         */
        background?: string;
        /**
         * Border color of a handle
         *
         * @designToken pdfeditor.handle.border.color
         */
        borderColor?: string;
        /**
         * Border width of a handle
         *
         * @designToken pdfeditor.handle.border.width
         */
        borderWidth?: string;
        /**
         * Border radius of a handle
         *
         * @designToken pdfeditor.handle.border.radius
         */
        borderRadius?: string;
    }

    interface Field {
        /**
         * Background of a field of the form
         *
         * @designToken pdfeditor.field.background
         */
        background?: string;
        /**
         * Border color of a field of the form
         *
         * @designToken pdfeditor.field.border.color
         */
        borderColor?: string;
        /**
         * Background of a field of the form on focus
         *
         * @designToken pdfeditor.field.focus.background
         */
        focusBackground?: string;
        /**
         * Border color of a field of the form on focus
         *
         * @designToken pdfeditor.field.focus.border.color
         */
        focusBorderColor?: string;
        /**
         * Color of the text of a field of the form
         *
         * @designToken pdfeditor.field.color
         */
        color?: string;
        /**
         * Border radius of a field of the form
         *
         * @designToken pdfeditor.field.border.radius
         */
        borderRadius?: string;
    }

    interface Editor {
        /**
         * Background of the box a text is typed in
         *
         * @designToken pdfeditor.editor.background
         */
        background?: string;
        /**
         * Border color of the box a text is typed in
         *
         * @designToken pdfeditor.editor.border.color
         */
        borderColor?: string;
        /**
         * Color of the caret and the selection hint in the box a text is typed in
         *
         * @designToken pdfeditor.editor.color
         */
        color?: string;
    }

    interface Placeholder {
        /**
         * Color of the message shown when there is no page
         *
         * @designToken pdfeditor.placeholder.color
         */
        color?: string;
        /**
         * Gap between the icon and the message
         *
         * @designToken pdfeditor.placeholder.gap
         */
        gap?: string;
    }

    /* Static Sections */
    type ColorScheme = CS<PdfEditorDesignTokens>;
    type CSS = ExtendedCSS;
    type Extend = ExtendedTokens;
}

/**
 *
 * _PdfEditor Design Tokens_
 *
 * @group components
 * @module pdfeditor
 * @see
 * --- ---
 * **Compatible Libraries**
 *
 * [Optimus UI](https://optimus.openng.org/theming/styled)
 *
 */
export interface PdfEditorDesignTokens extends DesignTokens<PdfEditorDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: PdfEditorTokenSections.Root;
    /**
     * Used to pass tokens of the toolbar section
     */
    toolbar?: PdfEditorTokenSections.Toolbar;
    /**
     * Used to pass tokens of the sidebar section
     */
    sidebar?: PdfEditorTokenSections.Sidebar;
    /**
     * Used to pass tokens of the thumbnail section
     */
    thumbnail?: PdfEditorTokenSections.Thumbnail;
    /**
     * Used to pass tokens of the stage section
     */
    stage?: PdfEditorTokenSections.Stage;
    /**
     * Used to pass tokens of the page section
     */
    page?: PdfEditorTokenSections.Page;
    /**
     * Used to pass tokens of the selection section
     */
    selection?: PdfEditorTokenSections.Selection;
    /**
     * Used to pass tokens of the handle section
     */
    handle?: PdfEditorTokenSections.Handle;
    /**
     * Used to pass tokens of the field section
     */
    field?: PdfEditorTokenSections.Field;
    /**
     * Used to pass tokens of the editor section
     */
    editor?: PdfEditorTokenSections.Editor;
    /**
     * Used to pass tokens of the placeholder section
     */
    placeholder?: PdfEditorTokenSections.Placeholder;
}
