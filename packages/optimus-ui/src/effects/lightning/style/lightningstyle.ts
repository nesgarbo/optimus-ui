import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-lightning',
    canvas: 'p-lightning-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-lightning-background`.
 */
@Injectable()
export class LightningStyle extends BaseStyle {
    name = 'lightning';

    classes = classes;

    style = /*css*/ `
        .p-lightning {
            --lightning-background: var(--p-lightning-background, transparent);
            position: relative;
            display: block;
            width: 100%;
            height: 100%;
            min-height: 8rem;
            overflow: hidden;
            background: var(--lightning-background);
        }
        .p-lightning-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
    `;
}

/**
 *
 * Lightning is an animated bolt drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/lightning/)
 *
 * @module lightningstyle
 *
 */
export enum LightningClasses {
    /**
     * Class name of the root element
     */
    root = 'p-lightning',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-lightning-canvas'
}
export interface LightningStyle extends BaseStyle {}
