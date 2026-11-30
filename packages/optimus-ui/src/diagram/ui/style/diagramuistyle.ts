import { Injectable } from '@angular/core';
import { Theme } from '@openng/optimus-ui-styled';
import { style } from '@openng/optimus-ui-styles/diagram-ui';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    editor: 'p-diagram-editor-ui',
    sidebar: 'p-diagram-sidebar-ui',
    canvas: 'p-diagram-canvas-ui',
    status: 'p-diagram-status-ui',
    toolbar: 'p-diagram-toolbar-ui',
    group: 'p-diagram-group',
    inspector: 'p-diagram-inspector-ui',
    section: 'p-diagram-section',
    palette: 'p-diagram-palette-ui',
    workspace: 'p-diagram-workspace-ui',
    persistence: 'p-diagram-persistence-ui',
    output: 'p-diagram-output-ui'
};

/** The structural style of the editor parts. The tokens are those of the diagram, so the theme of the diagram themes the parts. */
@Injectable()
export class DiagramUIStyle extends BaseStyle {
    name = 'diagramui';

    style = style;

    classes = classes;

    // The variables of the parts are the diagram's own: they are loaded under the diagram's name, once.
    override getComponentTheme = (params) => Theme.getComponent('diagram', params);
}

/**
 *
 * The editor parts of the diagram (shell, toolbar, palette, inspector, workspace, persistence and output).
 *
 * @module diagramuistyle
 *
 */
export enum DiagramUIClasses {
    /** Class name of the editor shell */
    editor = 'p-diagram-editor-ui',
    /** Class name of a sidebar */
    sidebar = 'p-diagram-sidebar-ui',
    /** Class name of the canvas region */
    canvas = 'p-diagram-canvas-ui',
    /** Class name of the status bar */
    status = 'p-diagram-status-ui',
    /** Class name of the toolbar */
    toolbar = 'p-diagram-toolbar-ui',
    /** Class name of a group of controls */
    group = 'p-diagram-group',
    /** Class name of the inspector */
    inspector = 'p-diagram-inspector-ui',
    /** Class name of a section of the inspector */
    section = 'p-diagram-section',
    /** Class name of the palette */
    palette = 'p-diagram-palette-ui',
    /** Class name of the workspace */
    workspace = 'p-diagram-workspace-ui',
    /** Class name of the persistence panel */
    persistence = 'p-diagram-persistence-ui',
    /** Class name of the output panel */
    output = 'p-diagram-output-ui'
}
