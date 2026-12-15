import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-cryptic-text',
    sr: 'p-cryptic-text-sr',
    text: 'p-cryptic-text-text'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-cryptic-text-color`.
 */
@Injectable()
export class CrypticTextStyle extends BaseStyle {
    name = 'crypticText';

    classes = classes;

    style = /*css*/ `
        .p-cryptic-text {
            color: var(--p-cryptic-text-color, currentColor);
            display: inline-block;
            white-space: pre-wrap;
        }
        .p-cryptic-text-sr {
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
 * Cryptic Text decodes from random characters into the real text.
 *
 * [Live Demo](https://optimus.openng.org/effects/cryptic-text/)
 *
 * @module cryptictextstyle
 *
 */
export enum CrypticTextClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-cryptic-text',
    /**
     * Class name of the visually hidden copy of the text for screen readers.
     */
    sr = 'p-cryptic-text-sr',
    /**
     * Class name of the animated characters.
     */
    text = 'p-cryptic-text-text'
}
export interface CrypticTextStyle extends BaseStyle {}
