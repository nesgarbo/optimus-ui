import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-shine-border'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-shine-border-border-radius`, `--p-shine-border-border-color`,
 * `--p-shine-border-border-width`, `--p-shine-border-duration`, `--p-shine-border-gradient-from`, `--p-shine-border-gradient-middle`, `--p-shine-border-gradient-to`.
 */
@Injectable()
export class ShineBorderStyle extends BaseStyle {
    name = 'shineBorder';

    classes = classes;

    style = /*css*/ `
        @property --shine-border-angle {
            syntax: '<angle>';
            inherits: false;
            initial-value: 0deg;
        }
        .p-shine-border {
            --shine-border-from: var(--p-shine-border-gradient-from, var(--p-orange-400, #ffaa40));
            --shine-border-middle: var(--p-shine-border-gradient-middle, var(--p-pink-400, #f472b6));
            --shine-border-to: var(--p-shine-border-gradient-to, var(--p-violet-500, #9c40ff));
            --shine-border-radius: var(--p-shine-border-border-radius, var(--p-border-radius-lg, 0.5rem));
            --shine-border-border: var(--p-shine-border-border-color, transparent);
            --shine-border-width: var(--p-shine-border-border-width, 1px);
            --shine-border-duration: var(--p-shine-border-duration, 6s);
            position: relative;
            display: block;
            border-radius: var(--shine-border-radius);
            border: var(--shine-border-width) solid var(--shine-border-border);
        }
        .p-shine-border::before {
            content: '';
            position: absolute;
            inset: calc(var(--shine-border-width) * -1);
            border-radius: inherit;
            padding: var(--shine-border-width);
            pointer-events: none;
            background: conic-gradient(from var(--shine-border-angle), transparent 0 55%, var(--shine-border-from), var(--shine-border-middle), var(--shine-border-to), transparent 95%);
            mask:
                linear-gradient(#fff 0 0) content-box,
                linear-gradient(#fff 0 0);
            mask-composite: exclude;
            animation: p-shine-border var(--shine-border-duration) linear infinite;
        }
        .p-shine-border[data-paused]::before {
            animation-play-state: paused;
        }
        @keyframes p-shine-border {
            to {
                --shine-border-angle: 360deg;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-shine-border::before {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Shine Border is an animated shining gradient border.
 *
 * [Live Demo](https://optimus.openng.org/effects/shine-border/)
 *
 * @module shineborderstyle
 *
 */
export enum ShineBorderClasses {
    /**
     * Class name of the root element
     */
    root = 'p-shine-border'
}
export interface ShineBorderStyle extends BaseStyle {}
