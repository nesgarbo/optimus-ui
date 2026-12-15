import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-light-rays',
    canvas: 'p-light-rays-canvas',
    content: 'p-light-rays-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-light-rays-background`, `--p-light-rays-color`, `--p-light-rays-rays-color`.
 */
@Injectable()
export class LightRaysStyle extends BaseStyle {
    name = 'lightRays';

    classes = classes;

    style = /*css*/ `
        .p-light-rays {
            --light-rays-background: var(--p-light-rays-background, var(--p-surface-950, #020617));
            --light-rays-color: var(--p-light-rays-color, var(--p-surface-0, #ffffff));
            --light-rays-rays-color: var(--p-light-rays-rays-color, var(--p-surface-0, #ffffff));
            position: relative;
            display: block;
            overflow: hidden;
            isolation: isolate;
            background: var(--light-rays-background);
            color: var(--light-rays-color);
        }
        .p-light-rays-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: -1;
            pointer-events: none;
        }
        .p-light-rays-content {
            position: relative;
        }
    `;
}

/**
 *
 * Light Rays are volumetric light rays drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/light-rays/)
 *
 * @module lightraysstyle
 *
 */
export enum LightRaysClasses {
    /**
     * Class name of the root element
     */
    root = 'p-light-rays',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-light-rays-canvas',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-light-rays-content'
}
export interface LightRaysStyle extends BaseStyle {}
