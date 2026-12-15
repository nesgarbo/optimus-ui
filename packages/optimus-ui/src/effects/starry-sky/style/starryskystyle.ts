import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-starrysky',
    canvas: 'p-starrysky-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-starrysky-color`, `--p-starrysky-sky-top`, `--p-starrysky-sky-bottom`, `--p-starrysky-star-color`, `--p-starrysky-shootingstar-head`, `--p-starrysky-shootingstar-trail`.
 */
@Injectable()
export class StarrySkyStyle extends BaseStyle {
    name = 'starrysky';

    classes = classes;

    style = /*css*/ `
        .p-starrysky {
            --ss-top: var(--p-starrysky-sky-top, #090a0f);
            --ss-bottom: var(--p-starrysky-sky-bottom, #1b2735);
            --ss-star: var(--p-starrysky-star-color, #ffffff);
            --ss-head: var(--p-starrysky-shootingstar-head, #cd8ef8);
            --ss-trail: var(--p-starrysky-shootingstar-trail, #80dffa);
            position: relative;
            display: block;
            overflow: hidden;
            background: radial-gradient(ellipse at bottom, var(--ss-bottom) 0%, var(--ss-top) 100%);
            color: var(--p-starrysky-color, #ffffff);
        }
        .p-starrysky-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
        }
    `;
}

/**
 *
 * Starry Sky effect, twinkling stars with occasional shooting stars drawn by one fragment shader (WebGPU, WebGL2, then Canvas2D).
 *
 * [Live Demo](https://optimus.openng.org/effects/starry-sky/)
 *
 * @module starryskystyle
 *
 */
export enum StarrySkyClasses {
    /**
     * Class name of the root element
     */
    root = 'p-starrysky',
    /**
     * Class name of the canvas the stars are drawn on
     */
    canvas = 'p-starrysky-canvas'
}
export interface StarrySkyStyle extends BaseStyle {}
