import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-halo',
    background: 'p-halo-bg',
    circle: 'p-halo-circle'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-halo-background`, `--p-halo-color`, `--p-halo-glow-first`, `--p-halo-glow-second`, `--p-halo-glow-third`, `--p-halo-shadow-first`, `--p-halo-shadow-second`, `--p-halo-shadow-third`.
 */
@Injectable()
export class HaloStyle extends BaseStyle {
    name = 'halo';

    classes = classes;

    style = /*css*/ `
        .p-halo {
            --halo-first: var(--p-halo-glow-first, #5fffda);
            --halo-second: var(--p-halo-glow-second, #46a8ff);
            --halo-third: var(--p-halo-glow-third, #cc32f6);
            --halo-size: 300px;
            --halo-gradient: var(--halo-first) 20%, var(--halo-second) 50%, var(--halo-third) 100%;
            --halo-shadow:
                calc(var(--halo-size) * -0.2) calc(var(--halo-size) * -0.2) calc(var(--halo-size) * 0.2) var(--p-halo-shadow-first, rgba(234, 255, 95, 0.8)),
                0 0 calc(var(--halo-size) * 0.2667) var(--p-halo-shadow-second, rgba(244, 173, 108, 0.5)),
                calc(var(--halo-size) * 0.4) calc(var(--halo-size) * 0.4) calc(var(--halo-size) * 0.4) var(--p-halo-shadow-third, rgba(225, 71, 181, 0.6));
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            background: var(--p-halo-background, var(--p-content-background, transparent));
            color: var(--p-halo-color, var(--p-content-color, inherit));
        }
        .p-halo-bg {
            position: absolute;
            inset: 0;
            display: flex;
            pointer-events: none;
            align-items: center;
            justify-content: center;
        }
        .p-halo-bg[data-position^='top'] {
            align-items: flex-start;
        }
        .p-halo-bg[data-position^='bottom'] {
            align-items: flex-end;
        }
        .p-halo-bg[data-position$='left'] {
            justify-content: flex-start;
        }
        .p-halo-bg[data-position$='right'] {
            justify-content: flex-end;
        }
        .p-halo-circle {
            width: var(--halo-size);
            height: var(--halo-size);
            border-radius: 50%;
            filter: blur(calc(var(--halo-size) * 0.5));
            will-change: transform;
            background: radial-gradient(circle at var(--halo-x, 30%) var(--halo-y, 30%), var(--halo-gradient));
            box-shadow: var(--halo-shadow);
        }
        .p-halo-circle.p-halo-drift {
            animation: p-halo-drift 10s ease-in-out infinite alternate;
        }
        @keyframes p-halo-drift {
            25% {
                transform: translate(20px, -20px);
            }
            50% {
                transform: translate(-20px, 20px);
            }
            75% {
                transform: translate(15px, -15px);
            }
            100% {
                transform: translate(0, 0);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-halo-circle.p-halo-drift {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Halo effect, a blurred colorful glow that drifts and follows the pointer.
 *
 * [Live Demo](https://optimus.openng.org/effects/halo/)
 *
 * @module halostyle
 *
 */
export enum HaloClasses {
    /**
     * Class name of the root element
     */
    root = 'p-halo',
    /**
     * Class name of the wrapper that positions the glow
     */
    background = 'p-halo-bg',
    /**
     * Class name of the glowing circle
     */
    circle = 'p-halo-circle'
}
export interface HaloStyle extends BaseStyle {}
