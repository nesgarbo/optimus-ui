import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-word-morph',
    sr: 'p-word-morph-sr',
    stage: 'p-word-morph-stage',
    word: 'p-word-morph-word',
    svg: 'p-word-morph-svg'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-word-morph-color`.
 */
@Injectable()
export class WordMorphStyle extends BaseStyle {
    name = 'wordMorph';

    classes = classes;

    style = /*css*/ `
        .p-word-morph {
            color: var(--p-word-morph-color, currentColor);
            display: inline-block;
            position: relative;
        }
        .p-word-morph-stage {
            display: inline-grid;
            justify-items: center;
        }
        .p-word-morph-word {
            grid-area: 1 / 1;
            white-space: nowrap;
        }
        .p-word-morph-sr {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
        }
        .p-word-morph-svg {
            position: absolute;
            width: 0;
            height: 0;
        }
    `;
}

/**
 *
 * Word Morph cycles through words with a liquid morph.
 *
 * [Live Demo](https://optimus.openng.org/effects/word-morph/)
 *
 * @module wordmorphstyle
 *
 */
export enum WordMorphClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-word-morph',
    /**
     * Class name of the visually hidden copy of the text for screen readers.
     */
    sr = 'p-word-morph-sr',
    /**
     * Class name of the stage that holds the two animated words.
     */
    stage = 'p-word-morph-stage',
    /**
     * Class name of each animated word.
     */
    word = 'p-word-morph-word',
    /**
     * Class name of the SVG that holds the threshold filter.
     */
    svg = 'p-word-morph-svg'
}
export interface WordMorphStyle extends BaseStyle {}
