import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    group: ({ line }) => ['p-split-text-group', { 'p-split-text-line': line }],
    root: 'p-split-text',
    sr: 'p-split-text-sr',
    unit: 'p-split-text-unit'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-split-text-color`.
 */
@Injectable()
export class SplitTextStyle extends BaseStyle {
    name = 'splitText';

    classes = classes;

    style = /*css*/ `
        .p-split-text {
            color: var(--p-split-text-color, currentColor);
            display: inline-block;
        }
        .p-split-text-sr {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .p-split-text-group {
            display: inline-block;
            white-space: nowrap;
        }
        .p-split-text-line {
            display: block;
            white-space: pre-wrap;
        }
        .p-split-text-unit {
            display: inline-block;
            will-change: transform, opacity;
        }
    `;
}

/**
 *
 * Split Text reveals text piece by piece when it scrolls into view.
 *
 * [Live Demo](https://optimus.openng.org/effects/split-text/)
 *
 * @module splittextstyle
 *
 */
export enum SplitTextClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-split-text',
    /**
     * Class name of the visually hidden copy of the text for screen readers.
     */
    sr = 'p-split-text-sr',
    /**
     * Class name of each group of pieces (a word or a line).
     */
    group = 'p-split-text-group',
    /**
     * Class name of each animated piece.
     */
    unit = 'p-split-text-unit'
}
export interface SplitTextStyle extends BaseStyle {}
