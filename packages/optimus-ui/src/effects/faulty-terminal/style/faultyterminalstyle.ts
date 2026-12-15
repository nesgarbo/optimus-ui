import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-faulty-terminal',
    canvas: 'p-faulty-terminal-canvas',
    content: 'p-faulty-terminal-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-faulty-terminal-background`, `--p-faulty-terminal-color`, `--p-faulty-terminal-screen-tint`.
 */
@Injectable()
export class FaultyTerminalStyle extends BaseStyle {
    name = 'faultyTerminal';

    classes = classes;

    style = /*css*/ `
        .p-faulty-terminal {
            --faulty-terminal-background: var(--p-faulty-terminal-background, #000000);
            --faulty-terminal-color: var(--p-faulty-terminal-color, var(--p-surface-0, #ffffff));
            --faulty-terminal-screen-tint: var(--p-faulty-terminal-screen-tint, #84bd7d);
            position: relative;
            display: block;
            overflow: hidden;
            isolation: isolate;
            background: var(--faulty-terminal-background);
            color: var(--faulty-terminal-color);
        }
        .p-faulty-terminal-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: -1;
            pointer-events: none;
        }
        .p-faulty-terminal-content {
            position: relative;
        }
    `;
}

/**
 *
 * Faulty Terminal is a flickering terminal screen of procedural digits drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/faulty-terminal/)
 *
 * @module faultyterminalstyle
 *
 */
export enum FaultyTerminalClasses {
    /**
     * Class name of the root element
     */
    root = 'p-faulty-terminal',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-faulty-terminal-canvas',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-faulty-terminal-content'
}
export interface FaultyTerminalStyle extends BaseStyle {}
