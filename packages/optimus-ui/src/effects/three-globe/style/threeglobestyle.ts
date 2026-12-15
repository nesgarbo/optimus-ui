import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-three-globe',
    canvas: 'p-three-globe-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-three-globe-globe-color`, `--p-three-globe-land-color`, `--p-three-globe-atmosphere-color`,
 * `--p-three-globe-light-color`, `--p-three-globe-arcs-first`, `--p-three-globe-arcs-second`, `--p-three-globe-arcs-third`.
 */
@Injectable()
export class ThreeGlobeStyle extends BaseStyle {
    name = 'threeGlobe';

    classes = classes;

    style = /*css*/ `
        .p-three-globe {
            --three-globe-globe: var(--p-three-globe-globe-color, var(--p-blue-950, #062056));
            --three-globe-land: var(--p-three-globe-land-color, rgba(255, 255, 255, 0.7));
            --three-globe-atmosphere: var(--p-three-globe-atmosphere-color, #ffffff);
            --three-globe-light: var(--p-three-globe-light-color, var(--p-sky-400, #38bdf8));
            --three-globe-arc-1: var(--p-three-globe-arcs-first, var(--p-cyan-500, #06b6d4));
            --three-globe-arc-2: var(--p-three-globe-arcs-second, var(--p-blue-500, #3b82f6));
            --three-globe-arc-3: var(--p-three-globe-arcs-third, var(--p-indigo-500, #6366f1));
            display: block;
            position: relative;
            aspect-ratio: 1;
        }
        .p-three-globe-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            touch-action: pan-y;
        }
        .p-three-globe-canvas[hidden] {
            display: block;
            visibility: hidden;
            pointer-events: none;
        }
    `;
}

/**
 *
 * Three Globe is a globe with animated arcs and pulse rings between locations, drawn with WebGPU (WebGL2 and Canvas2D as fallbacks).
 *
 * [Live Demo](https://optimus.openng.org/effects/three-globe/)
 *
 * @module threeglobestyle
 *
 */
export enum ThreeGlobeClasses {
    /**
     * Class name of the root element
     */
    root = 'p-three-globe',
    /**
     * Class name of the canvases the globe is drawn on (WebGPU, WebGL2 and Canvas2D, one of them visible)
     */
    canvas = 'p-three-globe-canvas'
}
export interface ThreeGlobeStyle extends BaseStyle {}
