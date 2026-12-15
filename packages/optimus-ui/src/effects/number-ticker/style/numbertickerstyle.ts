import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-number-ticker',
    sr: 'p-number-ticker-sr',
    value: 'p-number-ticker-value'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-number-ticker-color`.
 */
@Injectable()
export class NumberTickerStyle extends BaseStyle {
    name = 'numberTicker';

    classes = classes;

    style = /*css*/ `
        .p-number-ticker {
            color: var(--p-number-ticker-color, currentColor);
            display: inline-block;
            font-variant-numeric: tabular-nums;
        }
        .p-number-ticker-sr {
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
 * Number Ticker counts up (or down) to a value with an eased animation.
 *
 * [Live Demo](https://optimus.openng.org/effects/number-ticker/)
 *
 * @module numbertickerstyle
 *
 */
export enum NumberTickerClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-number-ticker',
    /**
     * Class name of the visually hidden final value for screen readers.
     */
    sr = 'p-number-ticker-sr',
    /**
     * Class name of the element that shows the counting value.
     */
    value = 'p-number-ticker-value'
}
export interface NumberTickerStyle extends BaseStyle {}
