import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-noise',
    canvas: 'p-noise-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-noise-grain-color`.
 */
@Injectable()
export class NoiseStyle extends BaseStyle {
    name = 'noise';

    classes = classes;

    style = /*css*/ `
        .p-noise {
            --noise-grain-color: var(--p-noise-grain-color, var(--p-surface-0, #ffffff));
            position: absolute;
            inset: 0;
            display: block;
            pointer-events: none;
            overflow: hidden;
        }
        .p-noise-canvas {
            display: block;
            width: 100%;
            height: 100%;
        }
        .p-noise-canvas[hidden] {
            display: none;
        }
    `;
}

/**
 *
 * Noise is an animated film grain drawn on a canvas (WebGPU, WebGL2 or Canvas2D).
 *
 * [Live Demo](https://optimus.openng.org/effects/noise/)
 *
 * @module noisestyle
 *
 */
export enum NoiseClasses {
    /**
     * Class name of the root element
     */
    root = 'p-noise',
    /**
     * Class name of the canvas the grain is drawn on
     */
    canvas = 'p-noise-canvas'
}
export interface NoiseStyle extends BaseStyle {}
