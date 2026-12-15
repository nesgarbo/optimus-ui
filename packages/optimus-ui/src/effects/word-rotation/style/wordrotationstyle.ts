import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-word-rotation', { 'p-word-rotation-reverse': instance.reverse() }],
    word: ({ active, prev }) => ['p-word-rotation-word', { 'p-word-rotation-active': active, 'p-word-rotation-prev': prev }]
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-word-rotation-color`.
 */
@Injectable()
export class WordRotationStyle extends BaseStyle {
    name = 'wordRotation';

    classes = classes;

    style = /*css*/ `
        .p-word-rotation {
            color: var(--p-word-rotation-color, currentColor);
            display: inline-grid;
            overflow: hidden;
            vertical-align: bottom;
        }
        .p-word-rotation-word {
            grid-area: 1 / 1;
            opacity: 0;
            transform: translateY(100%);
            transition:
                transform var(--word-rotation-duration, 500ms) cubic-bezier(0.22, 1, 0.36, 1),
                opacity var(--word-rotation-duration, 500ms);
        }
        .p-word-rotation-reverse .p-word-rotation-word {
            transform: translateY(-100%);
        }
        .p-word-rotation-word.p-word-rotation-prev {
            transform: translateY(-100%);
        }
        .p-word-rotation-reverse .p-word-rotation-word.p-word-rotation-prev {
            transform: translateY(100%);
        }
        .p-word-rotation-word.p-word-rotation-active {
            opacity: 1;
            transform: none;
        }
        @media (prefers-reduced-motion: reduce) {
            .p-word-rotation-word {
                transition: none;
            }
        }
    `;
}

/**
 *
 * Word Rotation swaps words in place with a vertical slide.
 *
 * [Live Demo](https://optimus.openng.org/effects/word-rotation/)
 *
 * @module wordrotationstyle
 *
 */
export enum WordRotationClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-word-rotation',
    /**
     * Class name of each word.
     */
    word = 'p-word-rotation-word'
}
export interface WordRotationStyle extends BaseStyle {}
