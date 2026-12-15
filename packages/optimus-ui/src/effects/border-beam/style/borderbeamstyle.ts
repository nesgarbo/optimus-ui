import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-border-beam',
    border: 'p-border-beam-border'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-border-beam-border-radius`, `--p-border-beam-border-color`,
 * `--p-border-beam-duration`, `--p-border-beam-size`, `--p-border-beam-gradient-from`, `--p-border-beam-gradient-to`.
 */
@Injectable()
export class BorderBeamStyle extends BaseStyle {
    name = 'borderBeam';

    classes = classes;

    style = /*css*/ `
        .p-border-beam {
            --border-beam-from: var(--p-border-beam-gradient-from, var(--p-orange-400, #ffaa40));
            --border-beam-to: var(--p-border-beam-gradient-to, var(--p-violet-500, #9c40ff));
            --border-beam-radius: var(--p-border-beam-border-radius, var(--p-border-radius-lg, 0.5rem));
            --border-beam-border: var(--p-border-beam-border-color, transparent);
            --border-beam-duration: var(--p-border-beam-duration, 12s);
            --border-beam-size: var(--p-border-beam-size, 250px);
            position: relative;
            display: block;
            border: 1px solid var(--border-beam-border);
            border-radius: var(--border-beam-radius);
        }
        .p-border-beam-border {
            position: absolute;
            inset: 0;
            border: 1px solid transparent;
            border-radius: inherit;
            pointer-events: none;
            mask: linear-gradient(transparent, transparent), linear-gradient(#fff, #fff);
            mask-clip: padding-box, border-box;
            mask-composite: intersect;
        }
        .p-border-beam-border::after {
            content: '';
            display: block;
            width: var(--border-beam-size);
            aspect-ratio: 1;
            offset-path: rect(0 auto auto 0 round 200px);
            offset-anchor: 90% 50%;
            background: linear-gradient(to left, var(--border-beam-from), var(--border-beam-to), transparent);
            animation: p-border-beam var(--border-beam-duration) infinite linear;
        }
        .p-border-beam[data-paused] .p-border-beam-border::after {
            animation-play-state: paused;
        }
        @keyframes p-border-beam {
            to {
                offset-distance: 100%;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-border-beam-border::after {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Border Beam is a light beam that travels around the border of its content.
 *
 * [Live Demo](https://optimus.openng.org/effects/border-beam/)
 *
 * @module borderbeamstyle
 *
 */
export enum BorderBeamClasses {
    /**
     * Class name of the root element
     */
    root = 'p-border-beam',
    /**
     * Class name of the element that carries the travelling beam
     */
    border = 'p-border-beam-border'
}
export interface BorderBeamStyle extends BaseStyle {}
