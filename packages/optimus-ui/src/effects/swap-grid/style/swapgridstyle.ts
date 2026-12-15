import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-swap-grid',
    status: 'p-swap-sr'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-swapgrid-gap`, `--p-swapgrid-item-border-radius`, `--p-swapgrid-item-dragging-shadow`, `--p-swapgrid-ring-color`.
 */
@Injectable()
export class SwapGridStyle extends BaseStyle {
    name = 'swapgrid';

    classes = classes;

    style = /*css*/ `
        .p-swap-grid {
            --swap-gap: var(--p-swapgrid-gap, 1rem);
            position: relative;
            display: grid;
            width: 100%;
            gap: var(--swap-gap);
        }
        .p-swap-sr {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
    `;
}

/**
 *
 * SwapGrid is a grid whose cells can be reordered by dragging or with the keyboard.
 *
 * [Live Demo](https://optimus.openng.org/effects/swap-grid/)
 *
 * @module swapgridstyle
 *
 */
export enum SwapGridClasses {
    /**
     * Class name of the root element
     */
    root = 'p-swap-grid',
    /**
     * Class name of the visually hidden live region that announces keyboard moves
     */
    status = 'p-swap-sr'
}
export interface SwapGridStyle extends BaseStyle {}
