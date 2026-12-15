import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-fuzzy-text',
    sr: 'p-fuzzy-text-sr',
    canvas: 'p-fuzzy-text-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-fuzzy-text-color`.
 */
@Injectable()
export class FuzzyTextStyle extends BaseStyle {
    name = 'fuzzyText';

    classes = classes;

    style = /*css*/ `
        .p-fuzzy-text {
            color: var(--p-fuzzy-text-color, currentColor);
            display: inline-block;
            line-height: 0;
        }
        .p-fuzzy-text-sr {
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
 * Fuzzy Text draws text on a canvas and shakes it row by row.
 *
 * [Live Demo](https://optimus.openng.org/effects/fuzzy-text/)
 *
 * @module fuzzytextstyle
 *
 */
export enum FuzzyTextClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-fuzzy-text',
    /**
     * Class name of the visually hidden copy of the text for screen readers.
     */
    sr = 'p-fuzzy-text-sr',
    /**
     * Class name of the canvas the text is drawn on.
     */
    canvas = 'p-fuzzy-text-canvas'
}
export interface FuzzyTextStyle extends BaseStyle {}
