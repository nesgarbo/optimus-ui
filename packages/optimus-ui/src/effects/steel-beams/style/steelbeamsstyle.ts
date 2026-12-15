import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-steel-beams',
    canvas: 'p-steel-beams-canvas',
    content: 'p-steel-beams-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-steel-beams-background`, `--p-steel-beams-color`, `--p-steel-beams-light-color`.
 */
@Injectable()
export class SteelBeamsStyle extends BaseStyle {
    name = 'steelBeams';

    classes = classes;

    style = /*css*/ `
        .p-steel-beams {
            --steel-beams-background: var(--p-steel-beams-background, var(--p-surface-950, #020617));
            --steel-beams-color: var(--p-steel-beams-color, var(--p-surface-0, #ffffff));
            --steel-beams-light-color: var(--p-steel-beams-light-color, var(--p-surface-0, #ffffff));
            position: relative;
            display: block;
            overflow: hidden;
            isolation: isolate;
            background: var(--steel-beams-background);
            color: var(--steel-beams-color);
        }
        .p-steel-beams-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: -1;
            pointer-events: none;
        }
        .p-steel-beams-content {
            position: relative;
        }
    `;
}

/**
 *
 * Steel Beams are dark steel-like beams with a moving highlight, drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/steel-beams/)
 *
 * @module steelbeamsstyle
 *
 */
export enum SteelBeamsClasses {
    /**
     * Class name of the root element
     */
    root = 'p-steel-beams',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-steel-beams-canvas',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-steel-beams-content'
}
export interface SteelBeamsStyle extends BaseStyle {}
