import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-typewriter',
    sr: 'p-typewriter-sr',
    text: 'p-typewriter-text',
    cursor: 'p-typewriter-cursor'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-typewriter-cursor-color`, `--p-typewriter-cursor-width`.
 */
@Injectable()
export class TypewriterStyle extends BaseStyle {
    name = 'typewriter';

    classes = classes;

    style = /*css*/ `
        .p-typewriter {
            --typewriter-cursor-color: var(--p-typewriter-cursor-color, currentColor);
            --typewriter-cursor-width: var(--p-typewriter-cursor-width, 0.08em);
            display: inline-block;
            white-space: pre-wrap;
        }
        .p-typewriter-sr {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .p-typewriter-cursor {
            display: inline-block;
            width: var(--typewriter-cursor-width);
            height: 1em;
            margin-left: var(--typewriter-cursor-width);
            vertical-align: text-bottom;
            background: var(--typewriter-cursor-color);
            animation: p-typewriter-blink 1s steps(1) infinite;
        }
        @keyframes p-typewriter-blink {
            50% {
                opacity: 0;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-typewriter-cursor {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Typewriter types, deletes and cycles through words.
 *
 * [Live Demo](https://optimus.openng.org/effects/typewriter/)
 *
 * @module typewriterstyle
 *
 */
export enum TypewriterClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-typewriter',
    /**
     * Class name of the visually hidden copy of the text for screen readers.
     */
    sr = 'p-typewriter-sr',
    /**
     * Class name of the element that shows the typed characters.
     */
    text = 'p-typewriter-text',
    /**
     * Class name of the blinking cursor.
     */
    cursor = 'p-typewriter-cursor'
}
export interface TypewriterStyle extends BaseStyle {}
