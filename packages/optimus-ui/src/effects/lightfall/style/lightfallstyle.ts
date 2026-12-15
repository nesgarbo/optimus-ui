import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-lightfall',
    canvas: 'p-lightfall-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-lightfall-background`, `--p-lightfall-color`, `--p-lightfall-beam-color`.
 */
@Injectable()
export class LightfallStyle extends BaseStyle {
    name = 'lightfall';

    classes = classes;

    style = /*css*/ `
        .p-lightfall {
            --lightfall-background: var(--p-lightfall-background, var(--p-surface-950, #020617));
            --lightfall-color: var(--p-lightfall-color, var(--p-surface-0, #ffffff));
            --lightfall-beam-color: var(--p-lightfall-beam-color, #c379ff);
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--lightfall-background);
            color: var(--lightfall-color);
        }
        .p-lightfall-canvas {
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
 * Lightfall is a volumetric light beam with fog and traveling wisps, drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/lightfall/)
 *
 * @module lightfallstyle
 *
 */
export enum LightfallClasses {
    /**
     * Class name of the root element
     */
    root = 'p-lightfall',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-lightfall-canvas'
}
export interface LightfallStyle extends BaseStyle {}
