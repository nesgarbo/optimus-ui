import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-gradient-text', { 'p-gradient-text-animated': instance.animated() }]
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-gradient-text-colors-first`, `--p-gradient-text-colors-second`, `--p-gradient-text-colors-third`.
 */
@Injectable()
export class GradientTextStyle extends BaseStyle {
    name = 'gradientText';

    classes = classes;

    style = /*css*/ `
        .p-gradient-text {
            --gradient-text-first: var(--p-gradient-text-colors-first, var(--p-rose-500, #f43f5e));
            --gradient-text-second: var(--p-gradient-text-colors-second, var(--p-purple-500, #a855f7));
            --gradient-text-third: var(--p-gradient-text-colors-third, var(--p-blue-500, #3b82f6));
            display: inline-block;
            background: var(--gradient-text-fill);
            background-size: 200% 100%;
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            -webkit-text-fill-color: transparent;
        }
        .p-gradient-text-animated {
            animation: p-gradient-text-flow var(--gradient-text-duration, 6s) linear infinite;
        }
        @keyframes p-gradient-text-flow {
            to {
                background-position: -200% 0;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-gradient-text-animated {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Gradient Text fills text with a gradient that can slowly flow.
 *
 * [Live Demo](https://optimus.openng.org/effects/gradient-text/)
 *
 * @module gradienttextstyle
 *
 */
export enum GradientTextClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-gradient-text'
}
export interface GradientTextStyle extends BaseStyle {}
