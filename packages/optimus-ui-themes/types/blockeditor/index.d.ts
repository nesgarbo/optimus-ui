/**
 *
 * BlockEditor Design Tokens
 *
 * @module blockeditor
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace BlockEditorTokenSections {
    interface Root {
        /**
         * Background of the editor
         *
         * @designToken blockeditor.background
         */
        background?: string;
        /**
         * Color of the text
         *
         * @designToken blockeditor.color
         */
        color?: string;
        /**
         * Border color of the editor
         *
         * @designToken blockeditor.border.color
         */
        borderColor?: string;
        /**
         * Border color of the editor on hover
         *
         * @designToken blockeditor.hover.border.color
         */
        hoverBorderColor?: string;
        /**
         * Border radius of the editor
         *
         * @designToken blockeditor.border.radius
         */
        borderRadius?: string;
        /**
         * Shadow of the editor
         *
         * @designToken blockeditor.shadow
         */
        shadow?: string;
        /**
         * Opacity of the editor while disabled
         *
         * @designToken blockeditor.disabled.opacity
         */
        disabledOpacity?: string;
        /**
         * Least height of the document
         *
         * @designToken blockeditor.min.height
         */
        minHeight?: string;
        /**
         * Padding of the document
         *
         * @designToken blockeditor.padding
         */
        padding?: string;
        /**
         * Room at the start of the document for the handles of a block
         *
         * @designToken blockeditor.gutter
         */
        gutter?: string;
        /**
         * Duration of the transitions
         *
         * @designToken blockeditor.transition.duration
         */
        transitionDuration?: string;
    }

    interface Focus {
        /**
         * Border color of the editor while focused
         *
         * @designToken blockeditor.focus.border.color
         */
        borderColor?: string;
        /**
         * Width of the focus ring
         *
         * @designToken blockeditor.focus.ring.width
         */
        ringWidth?: string;
        /**
         * Style of the focus ring
         *
         * @designToken blockeditor.focus.ring.style
         */
        ringStyle?: string;
        /**
         * Color of the focus ring
         *
         * @designToken blockeditor.focus.ring.color
         */
        ringColor?: string;
        /**
         * Offset of the focus ring
         *
         * @designToken blockeditor.focus.ring.offset
         */
        ringOffset?: string;
        /**
         * Shadow of the focus ring
         *
         * @designToken blockeditor.focus.ring.shadow
         */
        ringShadow?: string;
    }

    interface Invalid {
        /**
         * Border color of the editor while invalid
         *
         * @designToken blockeditor.invalid.border.color
         */
        borderColor?: string;
    }

    interface Placeholder {
        /**
         * Color of the placeholder
         *
         * @designToken blockeditor.placeholder.color
         */
        color?: string;
    }

    interface Content {
        /**
         * Line height of the text
         *
         * @designToken blockeditor.content.line.height
         */
        lineHeight?: string;
        /**
         * Space between blocks
         *
         * @designToken blockeditor.content.gap
         */
        gap?: string;
    }

    interface Heading {
        /**
         * Color of a heading
         *
         * @designToken blockeditor.heading.color
         */
        color?: string;
        /**
         * Font weight of a heading
         *
         * @designToken blockeditor.heading.font.weight
         */
        fontWeight?: string;
        /**
         * Line height of a heading
         *
         * @designToken blockeditor.heading.line.height
         */
        lineHeight?: string;
        /**
         * Space above a heading
         *
         * @designToken blockeditor.heading.margin.top
         */
        marginTop?: string;
        /**
         * Font size of a heading 1
         *
         * @designToken blockeditor.heading.font.size.h1
         */
        fontSizeH1?: string;
        /**
         * Font size of a heading 2
         *
         * @designToken blockeditor.heading.font.size.h2
         */
        fontSizeH2?: string;
        /**
         * Font size of a heading 3
         *
         * @designToken blockeditor.heading.font.size.h3
         */
        fontSizeH3?: string;
    }

    interface List {
        /**
         * Indent of the items of a list
         *
         * @designToken blockeditor.list.indent
         */
        indent?: string;
        /**
         * Space between the items of a list
         *
         * @designToken blockeditor.list.gap
         */
        gap?: string;
    }

    interface Quote {
        /**
         * Color of the bar of a quote
         *
         * @designToken blockeditor.quote.border.color
         */
        borderColor?: string;
        /**
         * Width of the bar of a quote
         *
         * @designToken blockeditor.quote.border.width
         */
        borderWidth?: string;
        /**
         * Color of the text of a quote
         *
         * @designToken blockeditor.quote.color
         */
        color?: string;
        /**
         * Space between the bar of a quote and its text
         *
         * @designToken blockeditor.quote.indent
         */
        indent?: string;
    }

    interface Code {
        /**
         * Background of code in a line
         *
         * @designToken blockeditor.code.background
         */
        background?: string;
        /**
         * Color of code in a line
         *
         * @designToken blockeditor.code.color
         */
        color?: string;
        /**
         * Border radius of code in a line
         *
         * @designToken blockeditor.code.border.radius
         */
        borderRadius?: string;
        /**
         * Padding of code in a line
         *
         * @designToken blockeditor.code.padding
         */
        padding?: string;
        /**
         * Font family of code
         *
         * @designToken blockeditor.code.font.family
         */
        fontFamily?: string;
    }

    interface CodeBlock {
        /**
         * Background of a code block
         *
         * @designToken blockeditor.code.block.background
         */
        background?: string;
        /**
         * Color of a code block
         *
         * @designToken blockeditor.code.block.color
         */
        color?: string;
        /**
         * Border color of a code block
         *
         * @designToken blockeditor.code.block.border.color
         */
        borderColor?: string;
        /**
         * Border radius of a code block
         *
         * @designToken blockeditor.code.block.border.radius
         */
        borderRadius?: string;
        /**
         * Padding of a code block
         *
         * @designToken blockeditor.code.block.padding
         */
        padding?: string;
    }

    interface Link {
        /**
         * Color of a link
         *
         * @designToken blockeditor.link.color
         */
        color?: string;
        /**
         * Color of a link on hover
         *
         * @designToken blockeditor.link.hover.color
         */
        hoverColor?: string;
    }

    interface Divider {
        /**
         * Color of a divider
         *
         * @designToken blockeditor.divider.border.color
         */
        borderColor?: string;
        /**
         * Space above and below a divider
         *
         * @designToken blockeditor.divider.margin
         */
        margin?: string;
    }

    interface Task {
        /**
         * Size of the check box of a to-do
         *
         * @designToken blockeditor.task.size
         */
        size?: string;
        /**
         * Space between the check box and the text of a to-do
         *
         * @designToken blockeditor.task.gap
         */
        gap?: string;
        /**
         * Border radius of the check box
         *
         * @designToken blockeditor.task.border.radius
         */
        borderRadius?: string;
        /**
         * Background of the check box
         *
         * @designToken blockeditor.task.background
         */
        background?: string;
        /**
         * Border color of the check box
         *
         * @designToken blockeditor.task.border.color
         */
        borderColor?: string;
        /**
         * Border color of the check box on hover
         *
         * @designToken blockeditor.task.hover.border.color
         */
        hoverBorderColor?: string;
        /**
         * Background of the check box when it is checked
         *
         * @designToken blockeditor.task.checked.background
         */
        checkedBackground?: string;
        /**
         * Border color of the check box when it is checked
         *
         * @designToken blockeditor.task.checked.border.color
         */
        checkedBorderColor?: string;
        /**
         * Color of the tick of the check box
         *
         * @designToken blockeditor.task.checked.color
         */
        checkedColor?: string;
        /**
         * Color of the text of a to-do that is done
         *
         * @designToken blockeditor.task.done.color
         */
        doneColor?: string;
    }

    interface Image {
        /**
         * Border radius of a picture
         *
         * @designToken blockeditor.image.border.radius
         */
        borderRadius?: string;
        /**
         * Outline color of a picture that is selected
         *
         * @designToken blockeditor.image.selected.outline.color
         */
        selectedOutlineColor?: string;
    }

    interface Overlay {
        /**
         * Background of the menus and the toolbar over the document
         *
         * @designToken blockeditor.overlay.background
         */
        background?: string;
        /**
         * Border color of the menus and the toolbar
         *
         * @designToken blockeditor.overlay.border.color
         */
        borderColor?: string;
        /**
         * Color of the menus and the toolbar
         *
         * @designToken blockeditor.overlay.color
         */
        color?: string;
        /**
         * Border radius of the menus and the toolbar
         *
         * @designToken blockeditor.overlay.border.radius
         */
        borderRadius?: string;
        /**
         * Shadow of the menus and the toolbar
         *
         * @designToken blockeditor.overlay.shadow
         */
        shadow?: string;
        /**
         * Padding of a menu
         *
         * @designToken blockeditor.overlay.padding
         */
        padding?: string;
        /**
         * Space between the entries of a menu
         *
         * @designToken blockeditor.overlay.gap
         */
        gap?: string;
        /**
         * Width of the slash menu
         *
         * @designToken blockeditor.overlay.width
         */
        width?: string;
        /**
         * Greatest height of a menu
         *
         * @designToken blockeditor.overlay.max.height
         */
        maxHeight?: string;
    }

    interface Item {
        /**
         * Background of an entry that is active or hovered
         *
         * @designToken blockeditor.item.hover.background
         */
        hoverBackground?: string;
        /**
         * Background of a toolbar button that is on
         *
         * @designToken blockeditor.item.active.background
         */
        activeBackground?: string;
        /**
         * Color of a toolbar button that is on
         *
         * @designToken blockeditor.item.active.color
         */
        activeColor?: string;
        /**
         * Padding of an entry
         *
         * @designToken blockeditor.item.padding
         */
        padding?: string;
        /**
         * Border radius of an entry
         *
         * @designToken blockeditor.item.border.radius
         */
        borderRadius?: string;
        /**
         * Space between the parts of an entry
         *
         * @designToken blockeditor.item.gap
         */
        gap?: string;
        /**
         * Color of an entry
         *
         * @designToken blockeditor.item.color
         */
        color?: string;
        /**
         * Color of an entry that is active or hovered
         *
         * @designToken blockeditor.item.focus.color
         */
        focusColor?: string;
        /**
         * Color of the line under the label of an entry
         *
         * @designToken blockeditor.item.description.color
         */
        descriptionColor?: string;
    }

    interface Group {
        /**
         * Padding of the heading of a group
         *
         * @designToken blockeditor.group.padding
         */
        padding?: string;
        /**
         * Font weight of the heading of a group
         *
         * @designToken blockeditor.group.font.weight
         */
        fontWeight?: string;
        /**
         * Color of the heading of a group
         *
         * @designToken blockeditor.group.color
         */
        color?: string;
        /**
         * Background of the heading of a group
         *
         * @designToken blockeditor.group.background
         */
        background?: string;
    }

    interface Shortcut {
        /**
         * Color of the hint on the right of an entry
         *
         * @designToken blockeditor.shortcut.color
         */
        color?: string;
        /**
         * Background of the hint on the right of an entry
         *
         * @designToken blockeditor.shortcut.background
         */
        background?: string;
        /**
         * Border radius of the hint on the right of an entry
         *
         * @designToken blockeditor.shortcut.border.radius
         */
        borderRadius?: string;
        /**
         * Font size of the hint on the right of an entry
         *
         * @designToken blockeditor.shortcut.font.size
         */
        fontSize?: string;
    }

    interface Icon {
        /**
         * Size of the box around the icon of an entry
         *
         * @designToken blockeditor.icon.size
         */
        size?: string;
        /**
         * Color of the icon of an entry
         *
         * @designToken blockeditor.icon.color
         */
        color?: string;
        /**
         * Color of the icon of an entry that is active or hovered
         *
         * @designToken blockeditor.icon.focus.color
         */
        focusColor?: string;
        /**
         * Background of the box around the icon of an entry
         *
         * @designToken blockeditor.icon.background
         */
        background?: string;
        /**
         * Border color of the box around the icon of an entry
         *
         * @designToken blockeditor.icon.border.color
         */
        borderColor?: string;
        /**
         * Border radius of the box around the icon of an entry
         *
         * @designToken blockeditor.icon.border.radius
         */
        borderRadius?: string;
    }

    interface Bubble {
        /**
         * Space between the buttons of the toolbar over a selection
         *
         * @designToken blockeditor.bubble.gap
         */
        gap?: string;
        /**
         * Padding of the toolbar over a selection
         *
         * @designToken blockeditor.bubble.padding
         */
        padding?: string;
    }

    interface Handle {
        /**
         * Size of a button by a block
         *
         * @designToken blockeditor.handle.size
         */
        size?: string;
        /**
         * Space between the buttons by a block
         *
         * @designToken blockeditor.handle.gap
         */
        gap?: string;
        /**
         * Color of the buttons by a block
         *
         * @designToken blockeditor.handle.color
         */
        color?: string;
    }

    interface Drop {
        /**
         * Color of the line that shows where a block is dropped
         *
         * @designToken blockeditor.drop.color
         */
        color?: string;
        /**
         * Height of the line that shows where a block is dropped
         *
         * @designToken blockeditor.drop.height
         */
        height?: string;
    }

    /* Static Sections */
    type ColorScheme = CS<BlockEditorDesignTokens>;
    type CSS = ExtendedCSS;
    type Extend = ExtendedTokens;
}

/**
 *
 * _BlockEditor Design Tokens_
 *
 * @group components
 * @module blockeditor
 * @see
 * --- ---
 * **Compatible Libraries**
 *
 * [Optimus UI](https://optimus.openng.org/theming/styled)
 *
 */
export interface BlockEditorDesignTokens extends DesignTokens<BlockEditorDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: BlockEditorTokenSections.Root;
    /**
     * Used to pass tokens of the focus section
     */
    focus?: BlockEditorTokenSections.Focus;
    /**
     * Used to pass tokens of the invalid section
     */
    invalid?: BlockEditorTokenSections.Invalid;
    /**
     * Used to pass tokens of the placeholder section
     */
    placeholder?: BlockEditorTokenSections.Placeholder;
    /**
     * Used to pass tokens of the content section
     */
    content?: BlockEditorTokenSections.Content;
    /**
     * Used to pass tokens of the heading section
     */
    heading?: BlockEditorTokenSections.Heading;
    /**
     * Used to pass tokens of the list section
     */
    list?: BlockEditorTokenSections.List;
    /**
     * Used to pass tokens of the quote section
     */
    quote?: BlockEditorTokenSections.Quote;
    /**
     * Used to pass tokens of the code section
     */
    code?: BlockEditorTokenSections.Code;
    /**
     * Used to pass tokens of the codeBlock section
     */
    codeBlock?: BlockEditorTokenSections.CodeBlock;
    /**
     * Used to pass tokens of the link section
     */
    link?: BlockEditorTokenSections.Link;
    /**
     * Used to pass tokens of the divider section
     */
    divider?: BlockEditorTokenSections.Divider;
    /**
     * Used to pass tokens of the task section
     */
    task?: BlockEditorTokenSections.Task;
    /**
     * Used to pass tokens of the image section
     */
    image?: BlockEditorTokenSections.Image;
    /**
     * Used to pass tokens of the overlay section
     */
    overlay?: BlockEditorTokenSections.Overlay;
    /**
     * Used to pass tokens of the item section
     */
    item?: BlockEditorTokenSections.Item;
    /**
     * Used to pass tokens of the group section
     */
    group?: BlockEditorTokenSections.Group;
    /**
     * Used to pass tokens of the shortcut section
     */
    shortcut?: BlockEditorTokenSections.Shortcut;
    /**
     * Used to pass tokens of the icon section
     */
    icon?: BlockEditorTokenSections.Icon;
    /**
     * Used to pass tokens of the bubble section
     */
    bubble?: BlockEditorTokenSections.Bubble;
    /**
     * Used to pass tokens of the handle section
     */
    handle?: BlockEditorTokenSections.Handle;
    /**
     * Used to pass tokens of the drop section
     */
    drop?: BlockEditorTokenSections.Drop;
}
