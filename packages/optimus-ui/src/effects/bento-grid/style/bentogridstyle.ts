import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-bento-grid'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-bentogrid-gap`, `--p-bentogrid-row-height`, `--p-bentogrid-item-background`, `--p-bentogrid-item-border-color`,
 * `--p-bentogrid-item-border-radius`, `--p-bentogrid-item-shadow-color`.
 */
@Injectable()
export class BentoGridStyle extends BaseStyle {
    name = 'bentogrid';

    classes = classes;

    style = /*css*/ `
        p-bento-grid.p-bento-grid {
            --bento-gap: var(--p-bentogrid-gap, 1rem);
            --bento-row-height: var(--p-bentogrid-row-height, 16rem);
            --bento-item-radius: var(--p-bentogrid-item-border-radius, 0.75rem);
            display: grid;
            width: 100%;
            grid-template-columns: repeat(var(--bento-columns, 3), minmax(0, 1fr));
            grid-auto-rows: var(--bento-row-height);
            gap: var(--bento-gap);
        }
        @media (max-width: 40rem) {
            p-bento-grid.p-bento-grid {
                grid-template-columns: minmax(0, 1fr);
            }
            p-bento-grid.p-bento-grid > .p-bento-item {
                grid-column: auto !important;
            }
        }
    `;
}

/**
 *
 * BentoGrid is a responsive bento layout of tiles.
 *
 * [Live Demo](https://optimus.openng.org/effects/bento-grid/)
 *
 * @module bentogridstyle
 *
 */
export enum BentoGridClasses {
    /**
     * Class name of the root element
     */
    root = 'p-bento-grid'
}
export interface BentoGridStyle extends BaseStyle {}
