import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-galaxy',
    canvas: 'p-galaxy-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-galaxy-background`.
 */
@Injectable()
export class GalaxyStyle extends BaseStyle {
    name = 'galaxy';

    classes = classes;

    style = /*css*/ `
        .p-galaxy {
            --galaxy-background: var(--p-galaxy-background, var(--p-surface-950, #020617));
            position: relative;
            display: block;
            width: 100%;
            height: 100%;
            min-height: 8rem;
            overflow: hidden;
            background: var(--galaxy-background);
        }
        .p-galaxy-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
    `;
}

/**
 *
 * Galaxy is a field of twinkling stars drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/galaxy/)
 *
 * @module galaxystyle
 *
 */
export enum GalaxyClasses {
    /**
     * Class name of the root element
     */
    root = 'p-galaxy',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-galaxy-canvas'
}
export interface GalaxyStyle extends BaseStyle {}
