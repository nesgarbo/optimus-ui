import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-gridpattern',
    pattern: 'p-gridpattern-bg',
    fade: 'p-gridpattern-fade'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-gridpattern-background`, `--p-gridpattern-grid-color`, `--p-gridpattern-grid-size`, `--p-gridpattern-fade-color`.
 */
@Injectable()
export class GridpatternStyle extends BaseStyle {
    name = 'gridpattern';

    classes = classes;

    style = /*css*/ `
        .p-gridpattern {
            --gp-color: var(--p-gridpattern-grid-color, color-mix(in srgb, var(--p-surface-500, #737373) 25%, transparent));
            --gp-size: var(--p-gridpattern-grid-size, 32px);
            --gp-fade: var(--p-gridpattern-fade-color, transparent);
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-gridpattern-background, transparent);
        }
        .p-gridpattern-bg {
            position: absolute;
            inset: 0;
            pointer-events: none;
            background-size: var(--gp-size) var(--gp-size);
            background-image: linear-gradient(to right, var(--gp-color) 1px, transparent 1px), linear-gradient(to bottom, var(--gp-color) 1px, transparent 1px);
        }
        .p-gridpattern-fade {
            position: absolute;
            inset: 0;
            background: var(--gp-fade);
            mask-image: radial-gradient(ellipse at center, transparent 10%, #000);
        }
    `;
}

/**
 *
 * Grid Pattern effect, square grid background with an edge vignette.
 *
 * [Live Demo](https://optimus.openng.org/effects/gridpattern/)
 *
 * @module gridpatternstyle
 *
 */
export enum GridpatternClasses {
    /**
     * Class name of the root element
     */
    root = 'p-gridpattern',
    /**
     * Class name of the layer that draws the grid
     */
    pattern = 'p-gridpattern-bg',
    /**
     * Class name of the vignette over the grid
     */
    fade = 'p-gridpattern-fade'
}
export interface GridpatternStyle extends BaseStyle {}
