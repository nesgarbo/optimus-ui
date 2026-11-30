import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Pass-through options of the diagram parts that draw markup.
 * @group Interface
 */
export interface DiagramPassThroughOptions {
    /** The root element of `p-diagram-root`. */
    root?: PassThroughOption<HTMLElement, any>;
    /** The alert the root shows while the scene has diagnostics. */
    diagnostics?: PassThroughOption<HTMLElement, any>;
    /** The element of `p-diagram-viewport`. */
    viewport?: PassThroughOption<HTMLElement, any>;
    /** The grid and rulers behind the scene. */
    aids?: PassThroughOption<SVGElement, any>;
    /** The transformed layer that holds the nodes, connectors and labels. */
    world?: PassThroughOption<HTMLElement, any>;
    /** One node. */
    node?: PassThroughOption<HTMLElement, any>;
    /** The content of a node. */
    nodeContent?: PassThroughOption<HTMLElement, any>;
    /** A port control. */
    port?: PassThroughOption<HTMLElement, any>;
    /** One connector. */
    connector?: PassThroughOption<SVGElement, any>;
    /** One label. */
    label?: PassThroughOption<HTMLElement, any>;
    /** The text area that edits a label. */
    labelEditor?: PassThroughOption<HTMLElement, any>;
    /** The layer that holds the handles and previews in viewport pixels. */
    overlay?: PassThroughOption<HTMLElement, any>;
    /** A resize, rotate or connector handle. */
    handle?: PassThroughOption<HTMLElement, any>;
    /** The selection rectangle. */
    marquee?: PassThroughOption<HTMLElement, any>;
    /** The snap guides. */
    guides?: PassThroughOption<SVGElement, any>;
    /** The preview of a connection being made. */
    preview?: PassThroughOption<SVGElement, any>;
    /** The live region that announces the graph. */
    announcer?: PassThroughOption<HTMLElement, any>;
    /** The context menu surface. */
    menu?: PassThroughOption<HTMLElement, any>;
    /** An entry of the context menu. */
    menuItem?: PassThroughOption<HTMLElement, any>;
    /** The tooltip surface. */
    tooltip?: PassThroughOption<HTMLElement, any>;
    /** The wrapper of a user handle. */
    userHandle?: PassThroughOption<HTMLElement, any>;
}

/**
 * @group Interface
 */
export type DiagramPassThrough<I = unknown> = PassThrough<I, DiagramPassThroughOptions>;
