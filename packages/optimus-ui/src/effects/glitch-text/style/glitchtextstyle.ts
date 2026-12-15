import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-glitch-text', { 'p-glitch-text-paused': !instance.visible() }],
    base: 'p-glitch-text-base',
    layerFirst: 'p-glitch-text-layer p-glitch-text-a',
    layerSecond: 'p-glitch-text-layer p-glitch-text-b'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-glitch-text-layers-background`, `--p-glitch-text-shadows-first`, `--p-glitch-text-shadows-second`.
 */
@Injectable()
export class GlitchTextStyle extends BaseStyle {
    name = 'glitchText';

    classes = classes;

    style = /*css*/ `
        .p-glitch-text {
            --glitch-text-background: var(--p-glitch-text-layers-background, var(--p-content-background, #fff));
            --glitch-text-first-shadow: var(--p-glitch-text-shadows-first, -4px 0 #ff0050);
            --glitch-text-second-shadow: var(--p-glitch-text-shadows-second, 4px 0 #00e5ff);
            position: relative;
            display: inline-block;
        }
        .p-glitch-text-layer {
            position: absolute;
            inset: 0;
            background: var(--glitch-text-background);
            overflow: hidden;
        }
        .p-glitch-text-a {
            left: 2px;
            text-shadow: var(--glitch-text-first-shadow);
            animation: p-glitch-a var(--glitch-text-a-duration, 3s) infinite linear alternate-reverse;
        }
        .p-glitch-text-b {
            left: -2px;
            text-shadow: var(--glitch-text-second-shadow);
            animation: p-glitch-b var(--glitch-text-b-duration, 2s) infinite linear alternate-reverse;
        }
        .p-glitch-text-paused .p-glitch-text-layer {
            animation-play-state: paused;
        }
        @keyframes p-glitch-a {
            0% {
                clip-path: inset(20% 0 70% 0);
            }
            10% {
                clip-path: inset(62% 0 8% 0);
            }
            20% {
                clip-path: inset(5% 0 85% 0);
            }
            30% {
                clip-path: inset(80% 0 3% 0);
            }
            40% {
                clip-path: inset(34% 0 44% 0);
            }
            50% {
                clip-path: inset(92% 0 1% 0);
            }
            60% {
                clip-path: inset(12% 0 60% 0);
            }
            70% {
                clip-path: inset(50% 0 30% 0);
            }
            80% {
                clip-path: inset(72% 0 12% 0);
            }
            90% {
                clip-path: inset(2% 0 90% 0);
            }
            100% {
                clip-path: inset(40% 0 40% 0);
            }
        }
        @keyframes p-glitch-b {
            0% {
                clip-path: inset(80% 0 5% 0);
            }
            12% {
                clip-path: inset(10% 0 78% 0);
            }
            25% {
                clip-path: inset(55% 0 20% 0);
            }
            37% {
                clip-path: inset(3% 0 90% 0);
            }
            50% {
                clip-path: inset(68% 0 10% 0);
            }
            62% {
                clip-path: inset(25% 0 55% 0);
            }
            75% {
                clip-path: inset(90% 0 2% 0);
            }
            87% {
                clip-path: inset(40% 0 35% 0);
            }
            100% {
                clip-path: inset(15% 0 70% 0);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-glitch-text-layer {
                display: none;
            }
        }
    `;
}

/**
 *
 * Glitch Text jitters two clipped copies of the text in opposite directions.
 *
 * [Live Demo](https://optimus.openng.org/effects/glitch-text/)
 *
 * @module glitchtextstyle
 *
 */
export enum GlitchTextClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-glitch-text',
    /**
     * Class name of the real text.
     */
    base = 'p-glitch-text-base',
    /**
     * Class name of the first decorative copy.
     */
    layerFirst = 'p-glitch-text-layer p-glitch-text-a',
    /**
     * Class name of the second decorative copy.
     */
    layerSecond = 'p-glitch-text-layer p-glitch-text-b'
}
export interface GlitchTextStyle extends BaseStyle {}
