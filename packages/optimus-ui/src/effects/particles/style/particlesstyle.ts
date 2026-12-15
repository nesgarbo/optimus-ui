import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-particles',
    canvas: 'p-particles-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-particles-background`, `--p-particles-particle-color`.
 */
@Injectable()
export class ParticlesStyle extends BaseStyle {
    name = 'particles';

    classes = classes;

    style = /*css*/ `
        .p-particles {
            --pt-color: var(--p-particles-particle-color, var(--p-surface-400, #9c9c9c));
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-particles-background, transparent);
        }
        .p-particles-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
        }
        .p-particles-canvas[hidden] {
            display: none;
        }
    `;
}

/**
 *
 * Particles effect, floating particles that react to the pointer.
 *
 * [Live Demo](https://optimus.openng.org/effects/particles/)
 *
 * @module particlesstyle
 *
 */
export enum ParticlesClasses {
    /**
     * Class name of the root element
     */
    root = 'p-particles',
    /**
     * Class name of the WebGPU and Canvas2D canvases the particles are drawn on
     */
    canvas = 'p-particles-canvas'
}
export interface ParticlesStyle extends BaseStyle {}
