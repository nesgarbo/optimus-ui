import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-rippleeffect',
    rings: 'p-rippleeffect-rings',
    ring: 'p-rippleeffect-ring'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-rippleeffect-background`, `--p-rippleeffect-ring-background`, `--p-rippleeffect-ring-border`, `--p-rippleeffect-ring-duration`.
 */
@Injectable()
export class RippleEffectStyle extends BaseStyle {
    name = 'rippleeffect';

    classes = classes;

    style = /*css*/ `
        .p-rippleeffect {
            --rp-color: var(--p-rippleeffect-ring-background, color-mix(in srgb, var(--p-surface-500, #737373) 50%, transparent));
            --rp-border: var(--p-rippleeffect-ring-border, color-mix(in srgb, var(--p-surface-500, #737373) 60%, transparent));
            --rp-duration: var(--p-rippleeffect-ring-duration, 2s);
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-rippleeffect-background, transparent);
        }
        .p-rippleeffect-rings {
            position: absolute;
            inset: 0;
            pointer-events: none;
            mask-image: linear-gradient(180deg, #fff, transparent);
        }
        .p-rippleeffect-ring {
            position: absolute;
            top: 50%;
            left: 50%;
            border-radius: 50%;
            background: var(--rp-color);
            border: 2px solid var(--rp-border);
            transform: translate(-50%, -50%) scale(1);
            animation: p-rippleeffect var(--rp-duration) ease infinite;
        }
        .p-rippleeffect[data-paused] .p-rippleeffect-ring {
            animation-play-state: paused;
        }
        @keyframes p-rippleeffect {
            50% {
                transform: translate(-50%, -50%) scale(0.9);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-rippleeffect-ring {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Ripple effect, concentric pulsing circles.
 *
 * [Live Demo](https://optimus.openng.org/effects/ripple/)
 *
 * @module rippleeffectstyle
 *
 */
export enum RippleEffectClasses {
    /**
     * Class name of the root element
     */
    root = 'p-rippleeffect',
    /**
     * Class name of the layer that holds the rings
     */
    rings = 'p-rippleeffect-rings',
    /**
     * Class name of a single ring
     */
    ring = 'p-rippleeffect-ring'
}
export interface RippleEffectStyle extends BaseStyle {}
