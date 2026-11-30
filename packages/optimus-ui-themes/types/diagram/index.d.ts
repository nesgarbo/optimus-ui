/**
 *
 * Diagram Design Tokens
 *
 * @module diagram
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace DiagramTokenSections {
    interface Root {
        /**
         * Background of root
         *
         * @designToken diagram.background
         */
        background?: string;
        /**
         * Text color of root
         *
         * @designToken diagram.color
         */
        color?: string;
        /**
         * Border color of root
         *
         * @designToken diagram.border.color
         */
        borderColor?: string;
        /**
         * Border radius of root
         *
         * @designToken diagram.border.radius
         */
        borderRadius?: string;
        /**
         * Height of the editor
         *
         * @designToken diagram.height
         */
        height?: string;
        /**
         * Opacity of root while disabled
         *
         * @designToken diagram.disabled.opacity
         */
        disabledOpacity?: string;
        /**
         * Font family of the labels and the controls
         *
         * @designToken diagram.font.family
         */
        fontFamily?: string;
    }

    interface Invalid {
        /**
         * Border color of root while invalid
         *
         * @designToken diagram.invalid.border.color
         */
        borderColor?: string;
    }

    interface Canvas {
        /**
         * Background of the canvas
         *
         * @designToken diagram.canvas.background
         */
        background?: string;
        /**
         * Color of the grid lines and dots
         *
         * @designToken diagram.canvas.grid.color
         */
        gridColor?: string;
        /**
         * Opacity of the grid
         *
         * @designToken diagram.canvas.grid.opacity
         */
        gridOpacity?: string;
    }

    interface Node {
        /**
         * Fill of a node
         *
         * @designToken diagram.node.background
         */
        background?: string;
        /**
         * Outline of a node
         *
         * @designToken diagram.node.border.color
         */
        borderColor?: string;
        /**
         * Outline width of a node
         *
         * @designToken diagram.node.border.width
         */
        borderWidth?: string;
        /**
         * Corner radius of a rectangular card, in world units
         *
         * @designToken diagram.node.border.radius
         */
        borderRadius?: string;
        /**
         * Text color of the labels of a node
         *
         * @designToken diagram.node.color
         */
        color?: string;
        /**
         * Padding of the content a node template draws
         *
         * @designToken diagram.node.content.padding
         */
        contentPadding?: string;
    }

    interface Connector {
        /**
         * Stroke of a connector
         *
         * @designToken diagram.connector.color
         */
        color?: string;
        /**
         * Stroke width of a connector
         *
         * @designToken diagram.connector.width
         */
        width?: string;
        /**
         * Stroke of a connector under the pointer
         *
         * @designToken diagram.connector.hover.color
         */
        hoverColor?: string;
        /**
         * Fill of hollow decorators and adornments
         *
         * @designToken diagram.connector.adornment.background
         */
        adornmentBackground?: string;
    }

    interface Selection {
        /**
         * Color of the outline, handles and marquee of the selection
         *
         * @designToken diagram.selection.color
         */
        color?: string;
        /**
         * Fill of the marquee
         *
         * @designToken diagram.selection.background
         */
        background?: string;
        /**
         * Color of the focus ring of the focused record
         *
         * @designToken diagram.selection.focus.color
         */
        focusColor?: string;
    }

    interface Handle {
        /**
         * Fill of a resize, rotate or connection handle
         *
         * @designToken diagram.handle.background
         */
        background?: string;
        /**
         * Outline of a handle
         *
         * @designToken diagram.handle.border.color
         */
        borderColor?: string;
        /**
         * Size of a handle, in CSS pixels
         *
         * @designToken diagram.handle.size
         */
        size?: string;
    }

    interface Guide {
        /**
         * Color of the snap guides and the previews of a drawing
         *
         * @designToken diagram.guide.color
         */
        color?: string;
    }

    interface Error {
        /**
         * Color of the feedback of an invalid connection
         *
         * @designToken diagram.error.color
         */
        color?: string;
    }

    interface Overlay {
        /**
         * Background of a menu, a tooltip and the inline label editor
         *
         * @designToken diagram.overlay.background
         */
        background?: string;
        /**
         * Border color of an overlay
         *
         * @designToken diagram.overlay.border.color
         */
        borderColor?: string;
        /**
         * Border radius of an overlay
         *
         * @designToken diagram.overlay.border.radius
         */
        borderRadius?: string;
        /**
         * Shadow of an overlay
         *
         * @designToken diagram.overlay.shadow
         */
        shadow?: string;
        /**
         * Padding of an overlay
         *
         * @designToken diagram.overlay.padding
         */
        padding?: string;
    }

    interface Toolbar {
        /**
         * Background of the toolbar
         *
         * @designToken diagram.toolbar.background
         */
        background?: string;
        /**
         * Gap between the controls of the toolbar
         *
         * @designToken diagram.toolbar.gap
         */
        gap?: string;
        /**
         * Padding of the toolbar
         *
         * @designToken diagram.toolbar.padding
         */
        padding?: string;
    }

    interface Panel {
        /**
         * Background of a side panel
         *
         * @designToken diagram.panel.background
         */
        background?: string;
        /**
         * Border color of a side panel
         *
         * @designToken diagram.panel.border.color
         */
        borderColor?: string;
        /**
         * Width of the panel at the start
         *
         * @designToken diagram.panel.width
         */
        width?: string;
        /**
         * Width of the panel at the end
         *
         * @designToken diagram.panel.inspector.width
         */
        inspectorWidth?: string;
        /**
         * Padding of a panel
         *
         * @designToken diagram.panel.padding
         */
        padding?: string;
        /**
         * Gap between the sections of a panel
         *
         * @designToken diagram.panel.gap
         */
        gap?: string;
    }

    /* Static Sections */
    type ColorScheme = CS<DiagramDesignTokens>;
    type CSS = ExtendedCSS;
    type Extend = ExtendedTokens;
}

/**
 *
 * _Diagram Design Tokens_
 *
 * @group components
 * @module diagram
 * @see
 * --- ---
 * **Compatible Libraries**
 *
 * [Optimus UI](https://optimus.openng.org/theming/styled)
 *
 */
export interface DiagramDesignTokens extends DesignTokens<DiagramDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: DiagramTokenSections.Root;
    /**
     * Used to pass tokens of the invalid section
     */
    invalid?: DiagramTokenSections.Invalid;
    /**
     * Used to pass tokens of the canvas section
     */
    canvas?: DiagramTokenSections.Canvas;
    /**
     * Used to pass tokens of the node section
     */
    node?: DiagramTokenSections.Node;
    /**
     * Used to pass tokens of the connector section
     */
    connector?: DiagramTokenSections.Connector;
    /**
     * Used to pass tokens of the selection section
     */
    selection?: DiagramTokenSections.Selection;
    /**
     * Used to pass tokens of the handle section
     */
    handle?: DiagramTokenSections.Handle;
    /**
     * Used to pass tokens of the guide section
     */
    guide?: DiagramTokenSections.Guide;
    /**
     * Used to pass tokens of the error section
     */
    error?: DiagramTokenSections.Error;
    /**
     * Used to pass tokens of the overlay section
     */
    overlay?: DiagramTokenSections.Overlay;
    /**
     * Used to pass tokens of the toolbar section
     */
    toolbar?: DiagramTokenSections.Toolbar;
    /**
     * Used to pass tokens of the panel section
     */
    panel?: DiagramTokenSections.Panel;
}
