import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-silk',
    canvas: 'p-silk-canvas',
    content: 'p-silk-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-silk-background`, `--p-silk-color`, `--p-silk-fabric-color`.
 */
@Injectable()
export class SilkStyle extends BaseStyle {
    name = 'silk';

    classes = classes;

    style = /*css*/ `
        .p-silk {
            --silk-background: var(--p-silk-background, var(--p-surface-950, #020617));
            --silk-color: var(--p-silk-color, var(--p-surface-0, #ffffff));
            --silk-fabric-color: var(--p-silk-fabric-color, #7B7481);
            position: relative;
            display: block;
            overflow: hidden;
            isolation: isolate;
            background: var(--silk-background);
            color: var(--silk-color);
        }
        .p-silk-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: -1;
            pointer-events: none;
        }
        .p-silk-content {
            position: relative;
        }
    `;
}

/**
 *
 * Silk is a flowing fabric background drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/silk/)
 *
 * @module silkstyle
 *
 */
export enum SilkClasses {
    /**
     * Class name of the root element
     */
    root = 'p-silk',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-silk-canvas',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-silk-content'
}
export interface SilkStyle extends BaseStyle {}
