import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-lava-lamp',
    canvas: 'p-lava-lamp-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-lava-lamp-background`, `--p-lava-lamp-balls-color`, `--p-lava-lamp-cursor-color`.
 */
@Injectable()
export class LavaLampStyle extends BaseStyle {
    name = 'lavaLamp';

    classes = classes;

    style = /*css*/ `
        .p-lava-lamp {
            --lava-lamp-background: var(--p-lava-lamp-background, var(--p-surface-950, #020617));
            --lava-lamp-balls-color: var(--p-lava-lamp-balls-color, var(--p-surface-0, #ffffff));
            --lava-lamp-cursor-color: var(--p-lava-lamp-cursor-color, var(--p-surface-0, #ffffff));
            position: relative;
            display: block;
            width: 100%;
            height: 100%;
            min-height: 8rem;
            overflow: hidden;
            background: var(--lava-lamp-background);
        }
        .p-lava-lamp-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
    `;
}

/**
 *
 * Lava Lamp is a set of merging metaballs drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/lava-lamp/)
 *
 * @module lavalampstyle
 *
 */
export enum LavaLampClasses {
    /**
     * Class name of the root element
     */
    root = 'p-lava-lamp',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-lava-lamp-canvas'
}
export interface LavaLampStyle extends BaseStyle {}
