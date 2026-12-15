import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-orb',
    canvas: 'p-orb-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-orb-background`.
 */
@Injectable()
export class OrbStyle extends BaseStyle {
    name = 'orb';

    classes = classes;

    style = /*css*/ `
        .p-orb {
            --orb-background: var(--p-orb-background, transparent);
            position: relative;
            display: block;
            width: 100%;
            height: 100%;
            min-height: 8rem;
            background: var(--orb-background);
        }
        .p-orb-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
    `;
}

/**
 *
 * Orb is a glowing animated sphere drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/orb/)
 *
 * @module orbstyle
 *
 */
export enum OrbClasses {
    /**
     * Class name of the root element
     */
    root = 'p-orb',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-orb-canvas'
}
export interface OrbStyle extends BaseStyle {}
