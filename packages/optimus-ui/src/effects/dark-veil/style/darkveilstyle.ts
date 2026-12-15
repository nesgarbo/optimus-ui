import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-dark-veil',
    canvas: 'p-dark-veil-canvas',
    content: 'p-dark-veil-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-dark-veil-background`, `--p-dark-veil-color`.
 */
@Injectable()
export class DarkVeilStyle extends BaseStyle {
    name = 'darkVeil';

    classes = classes;

    style = /*css*/ `
        .p-dark-veil {
            --dark-veil-background: var(--p-dark-veil-background, var(--p-surface-950, #020617));
            --dark-veil-color: var(--p-dark-veil-color, var(--p-surface-0, #ffffff));
            position: relative;
            display: block;
            overflow: hidden;
            isolation: isolate;
            background: var(--dark-veil-background);
            color: var(--dark-veil-color);
        }
        .p-dark-veil-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: -1;
            pointer-events: none;
        }
        .p-dark-veil-content {
            position: relative;
        }
    `;
}

/**
 *
 * Dark Veil is a slowly morphing dark background drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/dark-veil/)
 *
 * @module darkveilstyle
 *
 */
export enum DarkVeilClasses {
    /**
     * Class name of the root element
     */
    root = 'p-dark-veil',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-dark-veil-canvas',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-dark-veil-content'
}
export interface DarkVeilStyle extends BaseStyle {}
