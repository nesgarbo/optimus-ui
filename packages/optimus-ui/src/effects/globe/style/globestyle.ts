import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-globe',
    canvas: 'p-globe-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-globe-base-color`, `--p-globe-dot-color`, `--p-globe-marker-color`, `--p-globe-glow-color`.
 */
@Injectable()
export class GlobeStyle extends BaseStyle {
    name = 'globe';

    classes = classes;

    style = /*css*/ `
        .p-globe {
            --globe-base: var(--p-globe-base-color, var(--p-content-background, #ffffff));
            --globe-dot: var(--p-globe-dot-color, var(--p-text-color, #1f2937));
            --globe-marker: var(--p-globe-marker-color, var(--p-orange-500, #fb6415));
            --globe-glow: var(--p-globe-glow-color, var(--p-content-background, #ffffff));
            display: block;
            position: relative;
            aspect-ratio: 1;
        }
        .p-globe-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            touch-action: pan-y;
        }
        .p-globe-canvas[hidden] {
            display: block;
            visibility: hidden;
            pointer-events: none;
        }
    `;
}

/**
 *
 * Globe is a dotted globe with markers, drawn with WebGPU (WebGL2 and Canvas2D as fallbacks).
 *
 * [Live Demo](https://optimus.openng.org/effects/globe/)
 *
 * @module globestyle
 *
 */
export enum GlobeClasses {
    /**
     * Class name of the root element
     */
    root = 'p-globe',
    /**
     * Class name of the canvases the globe is drawn on (WebGPU, WebGL2 and Canvas2D, one of them visible)
     */
    canvas = 'p-globe-canvas'
}
export interface GlobeStyle extends BaseStyle {}
