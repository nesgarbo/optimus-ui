import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-gridscan',
    canvas: 'p-gridscan-canvas',
    content: 'p-gridscan-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-gridscan-background`, `--p-gridscan-color`, `--p-gridscan-grid-color`, `--p-gridscan-scan-color`.
 */
@Injectable()
export class GridScanStyle extends BaseStyle {
    name = 'gridscan';

    classes = classes;

    style = /*css*/ `
        .p-gridscan {
            --gridscan-background: var(--p-gridscan-background, var(--p-surface-950, #020617));
            --gridscan-color: var(--p-gridscan-color, var(--p-surface-0, #ffffff));
            --gridscan-grid-color: var(--p-gridscan-grid-color, #392e4e);
            --gridscan-scan-color: var(--p-gridscan-scan-color, #FF9FFC);
            position: relative;
            display: block;
            overflow: hidden;
            isolation: isolate;
            background: var(--gridscan-background);
            color: var(--gridscan-color);
        }
        .p-gridscan-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: -1;
            pointer-events: none;
        }
        .p-gridscan-content {
            position: relative;
        }
    `;
}

/**
 *
 * Grid Scan is a perspective grid with a moving scan line, drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/gridscan/)
 *
 * @module gridscanstyle
 *
 */
export enum GridScanClasses {
    /**
     * Class name of the root element
     */
    root = 'p-gridscan',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-gridscan-canvas',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-gridscan-content'
}
export interface GridScanStyle extends BaseStyle {}
