import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-circular-text', { 'p-circular-text-paused': !instance.visible(), 'p-circular-text-reverse': instance.direction() === 'counterclockwise' }],
    sr: 'p-circular-text-sr',
    ring: 'p-circular-text-ring',
    letter: 'p-circular-text-letter'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-circular-text-color`.
 */
@Injectable()
export class CircularTextStyle extends BaseStyle {
    name = 'circularText';

    classes = classes;

    style = /*css*/ `
        .p-circular-text {
            color: var(--p-circular-text-color, currentColor);
            display: inline-block;
            position: relative;
            width: var(--circular-text-size, 10rem);
            height: var(--circular-text-size, 10rem);
        }
        .p-circular-text-sr {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
        .p-circular-text-ring {
            position: absolute;
            inset: 0;
            animation: p-circular-text-spin var(--circular-text-duration, 20s) linear infinite;
        }
        .p-circular-text-reverse .p-circular-text-ring {
            animation-direction: reverse;
        }
        .p-circular-text-paused .p-circular-text-ring {
            animation-play-state: paused;
        }
        .p-circular-text-letter {
            position: absolute;
            left: 50%;
            top: 0;
            height: 50%;
            transform-origin: 50% 100%;
            white-space: pre;
        }
        @keyframes p-circular-text-spin {
            to {
                transform: rotate(360deg);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-circular-text-ring {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Circular Text lays text out on a circle that slowly spins.
 *
 * [Live Demo](https://optimus.openng.org/effects/circular-text/)
 *
 * @module circulartextstyle
 *
 */
export enum CircularTextClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-circular-text',
    /**
     * Class name of the visually hidden copy of the text for screen readers.
     */
    sr = 'p-circular-text-sr',
    /**
     * Class name of the spinning ring.
     */
    ring = 'p-circular-text-ring',
    /**
     * Class name of each letter.
     */
    letter = 'p-circular-text-letter'
}
export interface CircularTextStyle extends BaseStyle {}
