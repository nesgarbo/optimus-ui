import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-vortex',
    background: 'p-vortex-background',
    svg: 'p-vortex-svg',
    wave: 'p-vortex-wave',
    content: 'p-vortex-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-vortex-background`, `--p-vortex-color`, `--p-vortex-waves-blur`, `--p-vortex-waves-stroke`, `--p-vortex-waves-first-start`, `--p-vortex-waves-first-end`, `--p-vortex-waves-second-start`, `--p-vortex-waves-second-end`, `--p-vortex-animation-duration`.
 */
@Injectable()
export class VortexStyle extends BaseStyle {
    name = 'vortex';

    classes = classes;

    style = /*css*/ `
        .p-vortex {
            --vortex-background: var(--p-vortex-background, var(--p-surface-950, #020617));
            --vortex-color: var(--p-vortex-color, var(--p-surface-0, #ffffff));
            --vortex-waves-blur: var(--p-vortex-waves-blur, 3px);
            --vortex-waves-stroke: var(--p-vortex-waves-stroke, 8px);
            --vortex-waves-first-start: var(--p-vortex-waves-first-start, #8533ff);
            --vortex-waves-first-end: var(--p-vortex-waves-first-end, #9600fa);
            --vortex-waves-second-start: var(--p-vortex-waves-second-start, #0048a6);
            --vortex-waves-second-end: var(--p-vortex-waves-second-end, #8533ff);
            --vortex-animation-duration: var(--p-vortex-animation-duration, 8s);
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            isolation: isolate;
            background: var(--vortex-background);
            color: var(--vortex-color);
        }
        .p-vortex-background {
            position: absolute;
            inset: 0;
            overflow: hidden;
            filter: blur(var(--vortex-waves-blur));
            pointer-events: none;
            z-index: -1;
        }
        .p-vortex-svg {
            width: 110%;
            height: 100%;
            margin-left: -5%;
            opacity: 0.9;
        }
        .p-vortex-background > canvas.p-vortex-svg {
            position: absolute;
            top: 0;
            left: 0;
        }
        .p-vortex-wave {
            fill: none;
            stroke-width: var(--vortex-waves-stroke);
            opacity: 0.6;
            transform-origin: 50% 50%;
        }
        .p-vortex-animate {
            animation: p-vortex-wiggle calc(var(--vortex-animation-duration) * 2) infinite ease-in-out;
        }
        .p-vortex-animate .p-vortex-wave {
            animation: p-vortex-spin var(--vortex-animation-duration) infinite linear;
        }
        .p-vortex-content {
            position: relative;
        }
        @keyframes p-vortex-spin {
            0% {
                transform: rotateX(0deg) translateY(0) scale(1);
            }
            25% {
                transform: rotateX(90deg) translateY(-2%) scale(0.97);
            }
            50% {
                transform: rotateX(180deg) translateY(0) scale(1);
            }
            75% {
                transform: rotateX(270deg) translateY(2%) scale(1.03);
            }
            100% {
                transform: rotateX(360deg) translateY(0) scale(1);
            }
        }
        @keyframes p-vortex-wiggle {
            0%,
            100% {
                transform: rotate(-4deg);
            }
            50% {
                transform: rotate(4deg);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-vortex-animate,
            .p-vortex-animate .p-vortex-wave {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Vortex is a set of swirling gradient waves. A WebGPU canvas draws them (compute shader plus one instanced draw);
 * without WebGPU they are SVG paths animated with CSS.
 *
 * [Live Demo](https://optimus.openng.org/effects/vortex/)
 *
 * @module vortexstyle
 *
 */
export enum VortexClasses {
    /**
     * Class name of the root element
     */
    root = 'p-vortex',
    /**
     * Class name of the element that holds the waves
     */
    background = 'p-vortex-background',
    /**
     * Class name of the canvas or SVG the waves are drawn in
     */
    svg = 'p-vortex-svg',
    /**
     * Class name of each wave
     */
    wave = 'p-vortex-wave',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-vortex-content'
}
export interface VortexStyle extends BaseStyle {}
