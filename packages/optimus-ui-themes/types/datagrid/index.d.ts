/**
 *
 * DataGrid Design Tokens
 *
 * Tokens of the DataGrid. The names follow the original: dataGrid.row.hover.background is --p-data-grid-row-hover-background. A token the original theme
 * leaves unset has a fallback inside the stylesheet.
 *
 * @module datagrid
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace DataGridTokenSections {
    interface Root {
        /**
         * The background of the grid, of the cell editor and of the loading overlay
         *
         * @designToken dataGrid.surface
         */
        surface?: string;
        /**
         * The outer border, the lines between rows and the header line
         *
         * @designToken dataGrid.border.color
         */
        borderColor?: string;
        /**
         * The edge of the grid's own fields, such as the cell editor; darker than the lines, so a field is seen (WCAG 1.4.11)
         *
         * @designToken dataGrid.input.border.color
         */
        inputBorderColor?: string;
        /**
         * The corner radius of the grid
         *
         * @designToken dataGrid.border.radius
         */
        borderRadius?: string;
        /**
         * The text of the grid
         *
         * @designToken dataGrid.text.color
         */
        textColor?: string;
        /**
         * Secondary text: the loading overlay, the empty state, the row reorder handle
         *
         * @designToken dataGrid.muted.text.color
         */
        mutedTextColor?: string;
    }
    interface Header {
        /**
         * Header cells, column group cells and the p-data-grid-footer region
         *
         * @designToken dataGrid.header.background
         */
        background?: string;
        /**
         * The text of header cells
         *
         * @designToken dataGrid.header.text.color
         */
        textColor?: string;
    }
    interface Row {
        /**
         * The background of a row
         *
         * @designToken dataGrid.row.background
         */
        background?: string;
        /**
         * A row, or a group row, under the pointer while rowHover is on; a cell of the hovered column while columnHover is on
         *
         * @designToken dataGrid.row.hover.background
         */
        hoverBackground?: string;
        /**
         * How strongly the hover colour tints the row's own colour, 60% by default, so a class that colours a row still shows hover on top
         *
         * @designToken dataGrid.row.hover.strength
         */
        hoverStrength?: string;
        /**
         * Every other row while stripedRows is on
         *
         * @designToken dataGrid.row.striped.background
         */
        stripedBackground?: string;
        /**
         * A selected row or a selected cell of a range
         *
         * @designToken dataGrid.row.selected.background
         */
        selectedBackground?: string;
        /**
         * A selected row under the pointer, a stronger tint of the accent
         *
         * @designToken dataGrid.row.selected.hover.background
         */
        selectedHoverBackground?: string;
        /**
         * The text of a selected row
         *
         * @designToken dataGrid.row.selected.text.color
         */
        selectedTextColor?: string;
        /**
         * The text of the row number column, the muted text color unless set
         *
         * @designToken dataGrid.row.number.color
         */
        numberColor?: string;
        /**
         * The line inside the edge of a selected row or cell, so selection is not shown by color alone
         *
         * @designToken dataGrid.row.selected.border.color
         */
        selectedBorderColor?: string;
    }
    interface Gridline {
        /**
         * The lines between the columns while showGridlines is on, the border color unless set
         *
         * @designToken dataGrid.gridline.color
         */
        color?: string;
    }
    interface Group {
        /**
         * Group rows and the header cells of a column group
         *
         * @designToken dataGrid.group.background
         */
        background?: string;
    }
    interface Footer {
        /**
         * The footer row, tfoot cells and group footers
         *
         * @designToken dataGrid.footer.background
         */
        background?: string;
    }
    interface Detail {
        /**
         * The panel of a detail row
         *
         * @designToken dataGrid.detail.background
         */
        background?: string;
    }
    interface Frozen {
        /**
         * The line on the inner edge of the frozen columns, in a grid without gridlines
         *
         * @designToken dataGrid.frozen.seam.color
         */
        seamColor?: string;
    }
    interface Tree {
        /**
         * How far the toggle of a tree row moves in for each level, 20px unless set
         *
         * @designToken dataGrid.tree.indent
         */
        indent?: string;
    }
    interface Resize {
        /**
         * The width of the line that follows a column resize drag, 2px unless set
         *
         * @designToken dataGrid.resize.indicator.width
         */
        indicatorWidth?: string;
        /**
         * Its color, the range border color unless set
         *
         * @designToken dataGrid.resize.indicator.color
         */
        indicatorColor?: string;
    }
    interface Cell {
        /**
         * The padding of a cell, as a padding shorthand; see below
         *
         * @designToken dataGrid.cell.padding
         */
        padding?: string;
        /**
         * The cell padding of density="compact"
         *
         * @designToken dataGrid.cell.sm.padding
         */
        smPadding?: string;
        /**
         * The cell padding of density="comfortable"
         *
         * @designToken dataGrid.cell.lg.padding
         */
        lgPadding?: string;
        /**
         * The block padding of a cell, 0 unless set; it applies to every size and density
         *
         * @designToken dataGrid.cell.padding.block
         */
        paddingBlock?: string;
        /**
         * The inline padding of a cell, one length; when set it replaces the inline side of all three shorthand tokens
         *
         * @designToken dataGrid.cell.padding.inline
         */
        paddingInline?: string;
    }
    interface Focus {
        /**
         * The outline of the active cell, controls and the computing bar
         *
         * @designToken dataGrid.focus.ring.color
         */
        ringColor?: string;
        /**
         * The width of that outline
         *
         * @designToken dataGrid.focus.ring.width
         */
        ringWidth?: string;
        /**
         * Its offset; negative draws it inside the cell, so it is not clipped
         *
         * @designToken dataGrid.focus.ring.offset
         */
        ringOffset?: string;
    }
    interface Range {
        /**
         * The border of a selected range and the marks that show its edges
         *
         * @designToken dataGrid.range.border.color
         */
        borderColor?: string;
    }
    interface Sort {
        /**
         * The sort icon of a sorted column
         *
         * @designToken dataGrid.sort.active.color
         */
        activeColor?: string;
    }
    interface Selection {
        /**
         * The edge of the selection checkbox or radio button, at least 3:1 against the row (WCAG 1.4.11)
         *
         * @designToken dataGrid.selection.border.color
         */
        borderColor?: string;
        /**
         * That edge under the pointer
         *
         * @designToken dataGrid.selection.hover.border.color
         */
        hoverBorderColor?: string;
    }
    interface Accent {
        /**
         * The mark of the open tool panel and the background of its count badge. The default theme also takes the selected background and the range border from it, so one override recolours all three
         *
         * @designToken dataGrid.accent.color
         */
        color?: string;
        /**
         * The text of that badge
         *
         * @designToken dataGrid.accent.contrast.color
         */
        contrastColor?: string;
    }
    interface Invalid {
        /**
         * The border and the outline of a field that failed validation
         *
         * @designToken dataGrid.invalid.color
         */
        color?: string;
        /**
         * The message under that field
         *
         * @designToken dataGrid.invalid.text.color
         */
        textColor?: string;
    }
    interface Skeleton {
        /**
         * The bars of a row that has not arrived from a server
         *
         * @designToken dataGrid.skeleton.background
         */
        background?: string;
    }
    interface Flash {
        /**
         * The flash of a changed cell with no direction
         *
         * @designToken dataGrid.flash.color
         */
        color?: string;
        /**
         * The flash of a number that went up
         *
         * @designToken dataGrid.flash.up.color
         */
        upColor?: string;
        /**
         * The flash of a number that went down
         *
         * @designToken dataGrid.flash.down.color
         */
        downColor?: string;
        /**
         * The width of a line on the top edge of a flash that went up and the bottom edge of one that went down; 0px by default, which draws none
         *
         * @designToken dataGrid.flash.edge
         */
        edge?: string;
        /**
         * How long a flash lasts
         *
         * @designToken dataGrid.flash.duration
         */
        duration?: string;
    }
    interface Modified {
        /**
         * The corner mark of a changed cell (changes plugin)
         *
         * @designToken dataGrid.modified.color
         */
        color?: string;
        /**
         * The width and height of that mark
         *
         * @designToken dataGrid.modified.size
         */
        size?: string;
    }
    interface Search {
        /**
         * A text the toolbar search matched; see Filtering
         *
         * @designToken dataGrid.search.background
         */
        background?: string;
        /**
         * The match the search is on
         *
         * @designToken dataGrid.search.current.background
         */
        currentBackground?: string;
    }
    interface Overlay {
        /**
         * The stacking order of what floats over the page: drag ghosts, the drop and resize lines, and the context menu
         *
         * @designToken dataGrid.overlay.z.index
         */
        zIndex?: string;
        /**
         * The shadow of the context menu
         *
         * @designToken dataGrid.overlay.shadow
         */
        shadow?: string;
    }
    interface Drag {
        /**
         * The shadow of the ghost a column drag carries
         *
         * @designToken dataGrid.drag.shadow
         */
        shadow?: string;
    }
    interface Floating {
        /**
         * The shadow of the new rows button over the rows
         *
         * @designToken dataGrid.floating.shadow
         */
        shadow?: string;
    }
    interface Reveal {
        /**
         * The shadow of the box that shows the full text of a truncated cell
         *
         * @designToken dataGrid.reveal.shadow
         */
        shadow?: string;
    }
    interface ContextMenu {
        /**
         * The corner radius of the context menu
         *
         * @designToken dataGrid.context.menu.border.radius
         */
        borderRadius?: string;
    }
    interface ErrorRetry {
        /**
         * The corner radius of the retry button of the error overlay
         *
         * @designToken dataGrid.error.retry.border.radius
         */
        borderRadius?: string;
    }
    interface Motion {
        /**
         * The duration of a slide of rows or columns
         *
         * @designToken dataGrid.motion.duration
         */
        duration?: string;
        /**
         * The duration of a fade, for rows that enter and for large changes
         *
         * @designToken dataGrid.motion.fade.duration
         */
        fadeDuration?: string;
    }
    type ColorScheme = CS<DataGridDesignTokens>;
    type CSS = ExtendedCSS;
    type Extend = ExtendedTokens;
}

export interface DataGridDesignTokens extends DesignTokens<DataGridDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: DataGridTokenSections.Root;
    /**
     * Used to pass tokens of the header section
     */
    header?: DataGridTokenSections.Header;
    /**
     * Used to pass tokens of the row section
     */
    row?: DataGridTokenSections.Row;
    /**
     * Used to pass tokens of the gridline section
     */
    gridline?: DataGridTokenSections.Gridline;
    /**
     * Used to pass tokens of the group section
     */
    group?: DataGridTokenSections.Group;
    /**
     * Used to pass tokens of the footer section
     */
    footer?: DataGridTokenSections.Footer;
    /**
     * Used to pass tokens of the detail section
     */
    detail?: DataGridTokenSections.Detail;
    /**
     * Used to pass tokens of the frozen section
     */
    frozen?: DataGridTokenSections.Frozen;
    /**
     * Used to pass tokens of the tree section
     */
    tree?: DataGridTokenSections.Tree;
    /**
     * Used to pass tokens of the resize section
     */
    resize?: DataGridTokenSections.Resize;
    /**
     * Used to pass tokens of the cell section
     */
    cell?: DataGridTokenSections.Cell;
    /**
     * Used to pass tokens of the focus section
     */
    focus?: DataGridTokenSections.Focus;
    /**
     * Used to pass tokens of the range section
     */
    range?: DataGridTokenSections.Range;
    /**
     * Used to pass tokens of the sort section
     */
    sort?: DataGridTokenSections.Sort;
    /**
     * Used to pass tokens of the selection section
     */
    selection?: DataGridTokenSections.Selection;
    /**
     * Used to pass tokens of the accent section
     */
    accent?: DataGridTokenSections.Accent;
    /**
     * Used to pass tokens of the invalid section
     */
    invalid?: DataGridTokenSections.Invalid;
    /**
     * Used to pass tokens of the skeleton section
     */
    skeleton?: DataGridTokenSections.Skeleton;
    /**
     * Used to pass tokens of the flash section
     */
    flash?: DataGridTokenSections.Flash;
    /**
     * Used to pass tokens of the modified section
     */
    modified?: DataGridTokenSections.Modified;
    /**
     * Used to pass tokens of the search section
     */
    search?: DataGridTokenSections.Search;
    /**
     * Used to pass tokens of the overlay section
     */
    overlay?: DataGridTokenSections.Overlay;
    /**
     * Used to pass tokens of the drag section
     */
    drag?: DataGridTokenSections.Drag;
    /**
     * Used to pass tokens of the floating section
     */
    floating?: DataGridTokenSections.Floating;
    /**
     * Used to pass tokens of the reveal section
     */
    reveal?: DataGridTokenSections.Reveal;
    /**
     * Used to pass tokens of the context menu section
     */
    contextMenu?: DataGridTokenSections.ContextMenu;
    /**
     * Used to pass tokens of the error retry section
     */
    errorRetry?: DataGridTokenSections.ErrorRetry;
    /**
     * Used to pass tokens of the motion section
     */
    motion?: DataGridTokenSections.Motion;
}
