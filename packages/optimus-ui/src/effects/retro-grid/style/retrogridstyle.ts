import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-retrogrid',
    stage: 'p-retrogrid-stage',
    plane: 'p-retrogrid-plane',
    lines: 'p-retrogrid-lines',
    fade: 'p-retrogrid-fade'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-retrogrid-background`, `--p-retrogrid-grid-color`, `--p-retrogrid-grid-size`, `--p-retrogrid-grid-angle`, `--p-retrogrid-grid-duration`, `--p-retrogrid-fade-color`.
 */
@Injectable()
export class RetroGridStyle extends BaseStyle {
    name = 'retrogrid';

    classes = classes;

    style = /*css*/ `
        .p-retrogrid {
            --rg-color: var(--p-retrogrid-grid-color, color-mix(in srgb, var(--p-content-color, #000) 35%, transparent));
            --rg-fade: var(--p-retrogrid-fade-color, var(--p-content-background, #fff));
            --rg-cell: var(--p-retrogrid-grid-size, 60px);
            --rg-angle: var(--p-retrogrid-grid-angle, 35deg);
            --rg-duration: var(--p-retrogrid-grid-duration, 15s);
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-retrogrid-background, transparent);
        }
        .p-retrogrid-stage {
            position: absolute;
            inset: 0;
            pointer-events: none;
            perspective: 200px;
            opacity: 0.5;
            overflow: hidden;
        }
        .p-retrogrid-plane {
            position: absolute;
            inset: 0;
            margin-left: -100%;
            transform: rotateX(var(--rg-angle)) translateX(30%);
        }
        .p-retrogrid-lines {
            width: 600vw;
            height: 300vh;
            margin-left: -51%;
            transform-origin: 100% 0 0;
            background-size: var(--rg-cell) var(--rg-cell);
            will-change: transform;
            background-image: linear-gradient(90deg, var(--rg-color) 1px, transparent 0), linear-gradient(180deg, var(--rg-color) 1px, transparent 0);
            animation: p-retrogrid var(--rg-duration) linear infinite;
        }
        .p-retrogrid[data-paused] .p-retrogrid-lines {
            animation-play-state: paused;
        }
        .p-retrogrid-fade {
            position: absolute;
            inset: 0;
            background: linear-gradient(to top, var(--rg-fade), transparent 60%, var(--rg-fade));
        }
        @keyframes p-retrogrid {
            from {
                transform: translateY(-50%);
            }
            to {
                transform: translateY(0);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-retrogrid-lines {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Retro Grid effect, infinite 3D perspective grid scrolling toward the viewer.
 *
 * [Live Demo](https://optimus.openng.org/effects/retro-grid/)
 *
 * @module retrogridstyle
 *
 */
export enum RetroGridClasses {
    /**
     * Class name of the root element
     */
    root = 'p-retrogrid',
    /**
     * Class name of the perspective stage
     */
    stage = 'p-retrogrid-stage',
    /**
     * Class name of the tilted plane
     */
    plane = 'p-retrogrid-plane',
    /**
     * Class name of the scrolling grid lines
     */
    lines = 'p-retrogrid-lines',
    /**
     * Class name of the fade at the top and bottom edges
     */
    fade = 'p-retrogrid-fade'
}
export interface RetroGridStyle extends BaseStyle {}
