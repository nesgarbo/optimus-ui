import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-flickeringgrid',
    canvas: 'p-flickeringgrid-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-flickeringgrid-background`, `--p-flickeringgrid-square-color`.
 */
@Injectable()
export class FlickeringGridStyle extends BaseStyle {
    name = 'flickeringgrid';

    classes = classes;

    style = /*css*/ `
        .p-flickeringgrid {
            --fg-color: var(--p-flickeringgrid-square-color, var(--p-surface-500, #6b7280));
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-flickeringgrid-background, transparent);
        }
        .p-flickeringgrid-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
        }
        .p-flickeringgrid-canvas[hidden] {
            display: none;
        }
    `;
}

/**
 *
 * Flickering Grid effect, a grid of squares that randomly flicker.
 *
 * [Live Demo](https://optimus.openng.org/effects/flickering-grid/)
 *
 * @module flickeringgridstyle
 *
 */
export enum FlickeringGridClasses {
    /**
     * Class name of the root element
     */
    root = 'p-flickeringgrid',
    /**
     * Class name of the canvas the squares are drawn on
     */
    canvas = 'p-flickeringgrid-canvas'
}
export interface FlickeringGridStyle extends BaseStyle {}
