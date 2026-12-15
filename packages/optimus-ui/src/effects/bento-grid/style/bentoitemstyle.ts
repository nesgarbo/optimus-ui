import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-bento-item',
    background: 'p-bento-bg',
    foreground: 'p-bento-fg'
};

/** Styles of one tile. Colors and radius come from the `bentogrid` item design tokens. */
@Injectable()
export class BentoItemStyle extends BaseStyle {
    name = 'bentoitem';

    classes = classes;

    style = /*css*/ `
        .p-bento-item {
            position: relative;
            display: block;
            overflow: hidden;
            min-width: 0;
            background: var(--p-bentogrid-item-background, var(--p-content-background, transparent));
            border: 1px solid var(--p-bentogrid-item-border-color, var(--p-content-border-color, rgb(128 128 128 / 0.25)));
            border-radius: var(--bento-item-radius, var(--p-bentogrid-item-border-radius, 0.75rem));
        }
        .p-bento-item::after {
            content: '';
            position: absolute;
            inset: 0;
            pointer-events: none;
            box-shadow: inset 0 0 100px -20px var(--p-bentogrid-item-shadow-color, rgb(0 0 0 / 0.23));
        }
        .p-bento-bg {
            position: absolute;
            inset: 0;
        }
        .p-bento-fg {
            position: absolute;
            inset-inline-start: 1.5rem;
            bottom: 1.5rem;
            inset-inline-end: 1.5rem;
            z-index: 1;
        }
    `;
}

/**
 *
 * One tile of a BentoGrid.
 *
 * [Live Demo](https://optimus.openng.org/effects/bento-grid/)
 *
 * @module bentoitemstyle
 *
 */
export enum BentoItemClasses {
    /**
     * Class name of the root element
     */
    root = 'p-bento-item',
    /**
     * Class name of the decorative background layer
     */
    background = 'p-bento-bg',
    /**
     * Class name of the foreground layer
     */
    foreground = 'p-bento-fg'
}
export interface BentoItemStyle extends BaseStyle {}
