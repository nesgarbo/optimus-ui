import { Injectable } from '@angular/core';
import { style } from '@openng/optimus-ui-styles/diagram';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-diagram p-component', { 'p-diagram-readonly': instance.readOnly?.(), 'p-diagram-has-diagnostics': instance.diagnostics?.().length > 0 }],
    diagnostics: 'p-diagram-diagnostics',
    viewport: ({ instance }) => [
        'p-diagram-viewport',
        {
            'p-diagram-viewport-overview': instance.overview?.(),
            'p-diagram-viewport-interacting': instance.interacting?.(),
            'p-diagram-viewport-pan': instance.tool?.() === 'pan',
            'p-diagram-viewport-connect': instance.tool?.() === 'connect',
            'p-diagram-viewport-draw': instance.tool?.() === 'draw'
        }
    ],
    announcer: 'p-diagram-sr-only',
    instructions: 'p-diagram-sr-only',
    aids: 'p-diagram-aids',
    world: 'p-diagram-world',
    aggregate: 'p-diagram-aggregate',
    node: 'p-diagram-node',
    nodeShape: 'p-diagram-node-shape',
    nodeContent: 'p-diagram-node-content',
    nodeUnavailable: 'p-diagram-node-unavailable',
    nodePorts: 'p-diagram-node-ports',
    port: 'p-diagram-port',
    connector: 'p-diagram-connector',
    label: 'p-diagram-label',
    labelText: 'p-diagram-label-text',
    labelEditor: 'p-diagram-label-editor',
    overlay: 'p-diagram-overlay',
    handle: 'p-diagram-handle',
    marquee: 'p-diagram-marquee',
    guides: 'p-diagram-guides',
    preview: 'p-diagram-connection-preview',
    drawingPreview: 'p-diagram-drawing-preview',
    menu: 'p-diagram-context-menu',
    menuItem: 'p-diagram-context-menu-item',
    tooltip: 'p-diagram-tooltip',
    userHandle: 'p-diagram-user-handle'
};

@Injectable()
export class DiagramStyle extends BaseStyle {
    name = 'diagram';

    style = style;

    classes = classes;
}

/**
 *
 * Diagram is a native diagram editor: a store holds the model, a session holds the interaction, and the viewport draws the scene.
 *
 * [Live Demo](https://optimus.openng.org/diagram/)
 *
 * @module diagramstyle
 *
 */
export enum DiagramClasses {
    /** Class name of the root element */
    root = 'p-diagram',
    /** Class name of the alert that lists the diagnostics */
    diagnostics = 'p-diagram-diagnostics',
    /** Class name of the viewport */
    viewport = 'p-diagram-viewport',
    /** Class name of the transformed layer that holds the scene */
    world = 'p-diagram-world',
    /** Class name of a node */
    node = 'p-diagram-node',
    /** Class name of the shape of a node */
    nodeShape = 'p-diagram-node-shape',
    /** Class name of the content of a node */
    nodeContent = 'p-diagram-node-content',
    /** Class name of a port */
    port = 'p-diagram-port',
    /** Class name of a connector */
    connector = 'p-diagram-connector',
    /** Class name of a label */
    label = 'p-diagram-label',
    /** Class name of a resize, rotate or connector handle */
    handle = 'p-diagram-handle',
    /** Class name of the selection rectangle */
    marquee = 'p-diagram-marquee',
    /** Class name of the context menu */
    menu = 'p-diagram-context-menu',
    /** Class name of the tooltip */
    tooltip = 'p-diagram-tooltip',
    /** Class name of the wrapper of a user handle */
    userHandle = 'p-diagram-user-handle'
}

export interface DiagramStyle {
    /** Used to pass tokens of the component */
    name: string;
}
