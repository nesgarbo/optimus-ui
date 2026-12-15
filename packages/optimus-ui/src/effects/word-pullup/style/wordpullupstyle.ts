import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-word-pullup', { 'p-word-pullup-in': instance.shown(), 'p-word-pullup-down': instance.direction() === 'down' }],
    mask: 'p-word-pullup-mask',
    word: 'p-word-pullup-word'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-word-pullup-color`.
 */
@Injectable()
export class WordPullupStyle extends BaseStyle {
    name = 'wordPullup';

    classes = classes;

    style = /*css*/ `
        .p-word-pullup {
            color: var(--p-word-pullup-color, currentColor);
            display: inline-block;
        }
        .p-word-pullup-mask {
            display: inline-block;
            overflow: hidden;
            vertical-align: bottom;
        }
        .p-word-pullup-word {
            display: inline-block;
            transform: translateY(110%);
            transition: transform var(--word-pullup-duration, 500ms) cubic-bezier(0.22, 1, 0.36, 1) calc(var(--word-pullup-i, 0) * var(--word-pullup-stagger, 100ms));
        }
        .p-word-pullup-down .p-word-pullup-word {
            transform: translateY(-110%);
        }
        .p-word-pullup-in .p-word-pullup-word {
            transform: none;
        }
        @media (prefers-reduced-motion: reduce) {
            .p-word-pullup-word {
                transition: none;
            }
        }
    `;
}

/**
 *
 * Word Pullup slides words up (or down) out of a mask, one after another.
 *
 * [Live Demo](https://optimus.openng.org/effects/word-pullup/)
 *
 * @module wordpullupstyle
 *
 */
export enum WordPullupClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-word-pullup',
    /**
     * Class name of the mask that clips each word.
     */
    mask = 'p-word-pullup-mask',
    /**
     * Class name of each word.
     */
    word = 'p-word-pullup-word'
}
export interface WordPullupStyle extends BaseStyle {}
