import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-meteors',
    field: 'p-meteors-field',
    meteor: 'p-meteor',
    tail: 'p-meteor-tail'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-meteors-background`, `--p-meteors-meteor-color`.
 */
@Injectable()
export class MeteorsStyle extends BaseStyle {
    name = 'meteors';

    classes = classes;

    style = /*css*/ `
        .p-meteors {
            --mt-color: var(--p-meteors-meteor-color, var(--p-slate-500, #64748b));
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-meteors-background, transparent);
        }
        .p-meteors-field {
            position: absolute;
            inset: 0;
            pointer-events: none;
            overflow: hidden;
        }
        .p-meteor {
            position: absolute;
            top: -5px;
            width: 0.155rem;
            height: 0.155rem;
            border-radius: 50%;
            background: var(--mt-color);
            transform: rotate(var(--mt-angle, 215deg));
            animation: p-meteor 5s linear infinite;
        }
        .p-meteor-tail {
            position: absolute;
            top: 50%;
            left: 0;
            width: 50px;
            height: 1px;
            background: linear-gradient(to right, var(--mt-color), transparent);
            transform: translateY(-50%);
        }
        .p-meteors[data-paused] .p-meteor {
            animation-play-state: paused;
        }
        @keyframes p-meteor {
            0% {
                opacity: 1;
                transform: rotate(var(--mt-angle, 215deg)) translateX(0);
            }
            70% {
                opacity: 1;
            }
            100% {
                opacity: 0;
                transform: rotate(var(--mt-angle, 215deg)) translateX(calc(var(--mt-distance, 500px) * -1));
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-meteors-field {
                display: none;
            }
        }
    `;
}

/**
 *
 * Meteors effect, falling meteors background, pure CSS.
 *
 * [Live Demo](https://optimus.openng.org/effects/meteors/)
 *
 * @module meteorsstyle
 *
 */
export enum MeteorsClasses {
    /**
     * Class name of the root element
     */
    root = 'p-meteors',
    /**
     * Class name of the layer that holds the meteors
     */
    field = 'p-meteors-field',
    /**
     * Class name of a single meteor
     */
    meteor = 'p-meteor',
    /**
     * Class name of the tail of a meteor
     */
    tail = 'p-meteor-tail'
}
export interface MeteorsStyle extends BaseStyle {}
