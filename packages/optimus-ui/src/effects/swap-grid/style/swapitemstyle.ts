import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-swap-item', { 'p-swap-item-dragging': instance.dragging(), 'p-swap-item-over': instance.over(), 'p-swap-item-grabbed': instance.grabbed(), 'p-swap-item-disabled': instance.swapDisabled() }]
};

/**
 * Styles of one cell. Radius, shadow and outline color come from the `swapgrid` design tokens.
 * Touch: cells keep the default `touch-action`, so the page scrolls when a touch starts on one.
 * Touch drags start after a short press, or straight away from the `handle` selector (which gets `touch-action: none`).
 */
@Injectable()
export class SwapItemStyle extends BaseStyle {
    name = 'swapitem';

    classes = classes;

    style = /*css*/ `
        .p-swap-item {
            --swap-ring: var(--p-swapgrid-ring-color, var(--p-primary-color, currentColor));
            cursor: grab;
            user-select: none;
            -webkit-user-select: none;
            -webkit-touch-callout: none;
            border-radius: var(--p-swapgrid-item-border-radius, 0.75rem);
        }
        .p-swap-item:focus-visible {
            outline: 2px solid var(--swap-ring);
            outline-offset: 2px;
        }
        .p-swap-item-disabled {
            cursor: default;
        }
        .p-swap-item-dragging {
            z-index: 10;
            cursor: grabbing;
            box-shadow: var(--p-swapgrid-item-dragging-shadow, 0 12px 32px rgb(0 0 0 / 0.25));
        }
        .p-swap-item-over {
            outline: 2px dashed var(--swap-ring);
            outline-offset: 2px;
        }
        .p-swap-item-grabbed {
            outline: 2px solid var(--swap-ring);
            outline-offset: 2px;
        }
    `;
}

/**
 *
 * One cell of a SwapGrid.
 *
 * [Live Demo](https://optimus.openng.org/effects/swap-grid/)
 *
 * @module swapitemstyle
 *
 */
export enum SwapItemClasses {
    /**
     * Class name of the root element
     */
    root = 'p-swap-item',
    /**
     * Class name of the cell being dragged
     */
    dragging = 'p-swap-item-dragging',
    /**
     * Class name of the cell that is the current drop target
     */
    over = 'p-swap-item-over',
    /**
     * Class name of the cell grabbed with the keyboard
     */
    grabbed = 'p-swap-item-grabbed',
    /**
     * Class name of a cell that stays fixed
     */
    disabled = 'p-swap-item-disabled'
}
export interface SwapItemStyle extends BaseStyle {}
