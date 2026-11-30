/**
 *
 * Spreadsheet Design Tokens
 *
 * @module spreadsheet
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace SpreadsheetTokenSections {
    interface Root {
        /**
         * Background of root, seen until the sheet is drawn
         *
         * @designToken spreadsheet.background
         */
        background?: string;
        /**
         * Text color of root
         *
         * @designToken spreadsheet.color
         */
        color?: string;
        /**
         * Border color of root
         *
         * @designToken spreadsheet.border.color
         */
        borderColor?: string;
        /**
         * Border radius of root
         *
         * @designToken spreadsheet.border.radius
         */
        borderRadius?: string;
        /**
         * Height of root
         *
         * @designToken spreadsheet.height
         */
        height?: string;
        /**
         * Opacity of root while disabled
         *
         * @designToken spreadsheet.disabled.opacity
         */
        disabledOpacity?: string;
    }

    interface Invalid {
        /**
         * Border color of root while invalid
         *
         * @designToken spreadsheet.invalid.border.color
         */
        borderColor?: string;
    }

    interface Toolbar {
        /**
         * Background of the toolbar and the formula bar
         *
         * @designToken spreadsheet.toolbar.background
         */
        background?: string;
        /**
         * Gap between the controls of the toolbar
         *
         * @designToken spreadsheet.toolbar.gap
         */
        gap?: string;
        /**
         * Padding of the toolbar
         *
         * @designToken spreadsheet.toolbar.padding
         */
        padding?: string;
    }

    interface Header {
        /**
         * Background of the headers of the rows and columns
         *
         * @designToken spreadsheet.header.background
         */
        background?: string;
        /**
         * Text color of the headers
         *
         * @designToken spreadsheet.header.color
         */
        color?: string;
        /**
         * Border color of the headers
         *
         * @designToken spreadsheet.header.border.color
         */
        borderColor?: string;
        /**
         * Background of the header of a selected row or column
         *
         * @designToken spreadsheet.header.active.background
         */
        activeBackground?: string;
        /**
         * Text color of the header of a selected row or column
         *
         * @designToken spreadsheet.header.active.color
         */
        activeColor?: string;
    }

    interface Cell {
        /**
         * Text color of a cell
         *
         * @designToken spreadsheet.cell.color
         */
        color?: string;
        /**
         * Color of the grid lines
         *
         * @designToken spreadsheet.cell.border.color
         */
        borderColor?: string;
        /**
         * Padding of a cell
         *
         * @designToken spreadsheet.cell.padding
         */
        padding?: string;
        /**
         * Font size of a cell
         *
         * @designToken spreadsheet.cell.font.size
         */
        fontSize?: string;
    }

    interface Selection {
        /**
         * Color of the border of the selected cells
         *
         * @designToken spreadsheet.selection.color
         */
        color?: string;
        /**
         * Background of the selected cells
         *
         * @designToken spreadsheet.selection.background
         */
        background?: string;
    }

    interface Panel {
        /**
         * Background of the filter list
         *
         * @designToken spreadsheet.panel.background
         */
        background?: string;
        /**
         * Border color of the filter list
         *
         * @designToken spreadsheet.panel.border.color
         */
        borderColor?: string;
        /**
         * Border radius of the filter list
         *
         * @designToken spreadsheet.panel.border.radius
         */
        borderRadius?: string;
        /**
         * Shadow of the filter list and of a chart
         *
         * @designToken spreadsheet.panel.shadow
         */
        shadow?: string;
        /**
         * Padding of the filter list
         *
         * @designToken spreadsheet.panel.padding
         */
        padding?: string;
        /**
         * Gap between the parts of the filter list
         *
         * @designToken spreadsheet.panel.gap
         */
        gap?: string;
    }

    /* Static Sections */
    type ColorScheme = CS<SpreadsheetDesignTokens>;
    type CSS = ExtendedCSS;
    type Extend = ExtendedTokens;
}

/**
 *
 * _Spreadsheet Design Tokens_
 *
 * @group components
 * @module spreadsheet
 * @see
 * --- ---
 * **Compatible Libraries**
 *
 * [Optimus UI](https://optimus.openng.org/theming/styled)
 *
 */
export interface SpreadsheetDesignTokens extends DesignTokens<SpreadsheetDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: SpreadsheetTokenSections.Root;
    /**
     * Used to pass tokens of the invalid section
     */
    invalid?: SpreadsheetTokenSections.Invalid;
    /**
     * Used to pass tokens of the toolbar section
     */
    toolbar?: SpreadsheetTokenSections.Toolbar;
    /**
     * Used to pass tokens of the header section
     */
    header?: SpreadsheetTokenSections.Header;
    /**
     * Used to pass tokens of the cell section
     */
    cell?: SpreadsheetTokenSections.Cell;
    /**
     * Used to pass tokens of the selection section
     */
    selection?: SpreadsheetTokenSections.Selection;
    /**
     * Used to pass tokens of the panel section
     */
    panel?: SpreadsheetTokenSections.Panel;
}
