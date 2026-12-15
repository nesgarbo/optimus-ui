import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-neon-underline', { 'p-neon-underline-pulse': instance.pulse() }]
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-neon-underline-line-middle`, `--p-neon-underline-line-side`.
 */
@Injectable()
export class NeonUnderlineStyle extends BaseStyle {
    name = 'neonUnderline';

    classes = classes;

    style = /*css*/ `
        .p-neon-underline {
            --neon-underline-middle: var(--p-neon-underline-line-middle, var(--p-cyan-400, #22d3ee));
            --neon-underline-side: var(--p-neon-underline-line-side, var(--p-indigo-500, #6366f1));
            position: relative;
            display: inline-block;
            padding-bottom: 0.2em;
        }
        .p-neon-underline::before,
        .p-neon-underline::after {
            content: '';
            position: absolute;
            bottom: 0;
            left: 50%;
            width: var(--neon-underline-width, 100%);
            height: var(--neon-underline-thickness, 2px);
            translate: -50% 0;
            background: linear-gradient(90deg, transparent, var(--neon-underline-side), var(--neon-underline-middle), var(--neon-underline-side), transparent);
            pointer-events: none;
        }
        .p-neon-underline::before {
            height: calc(var(--neon-underline-thickness, 2px) * 4);
            bottom: calc(var(--neon-underline-thickness, 2px) * -1.5);
            filter: blur(6px);
            opacity: 0.8;
        }
        .p-neon-underline-pulse::before {
            animation: p-neon-pulse 2.4s ease-in-out infinite;
        }
        @keyframes p-neon-pulse {
            50% {
                opacity: 0.35;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-neon-underline-pulse::before {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Neon Underline shows text with a glowing underline that fades out at the sides.
 *
 * [Live Demo](https://optimus.openng.org/effects/neon-underline/)
 *
 * @module neonunderlinestyle
 *
 */
export enum NeonUnderlineClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-neon-underline'
}
export interface NeonUnderlineStyle extends BaseStyle {}
