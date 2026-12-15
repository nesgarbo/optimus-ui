import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-floodlight',
    side: 'p-floodlight-side',
    beam: 'p-floodlight-beam'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-floodlight-background`, `--p-floodlight-color`, `--p-floodlight-beams-first`, `--p-floodlight-beams-second`, `--p-floodlight-beams-third`, `--p-floodlight-beams-width`, `--p-floodlight-beams-rotation`, `--p-floodlight-animation-duration`.
 */
@Injectable()
export class FloodlightStyle extends BaseStyle {
    name = 'floodlight';

    classes = classes;

    style = /*css*/ `
        .p-floodlight {
            --floodlight-background: var(--p-floodlight-background, var(--p-surface-950, #020617));
            --floodlight-color: var(--p-floodlight-color, var(--p-surface-0, #ffffff));
            --floodlight-beams-first: var(--p-floodlight-beams-first, radial-gradient(68.54% 68.72% at 55.02% 31.46%, hsla(210, 100%, 85%, 0.15) 0, hsla(210, 100%, 55%, 0.05) 50%, hsla(210, 100%, 45%, 0) 80%));
            --floodlight-beams-second: var(--p-floodlight-beams-second, radial-gradient(50% 50% at 50% 50%, hsla(210, 100%, 85%, 0.1) 0, hsla(210, 100%, 55%, 0.02) 80%, transparent 100%));
            --floodlight-beams-third: var(--p-floodlight-beams-third, radial-gradient(50% 50% at 50% 50%, hsla(210, 100%, 85%, 0.1) 0, hsla(210, 100%, 45%, 0.02) 80%, transparent 100%));
            --floodlight-beams-width: var(--p-floodlight-beams-width, clamp(50px, 50%, 350px));
            --floodlight-beams-rotation: var(--p-floodlight-beams-rotation, 45deg);
            --floodlight-animation-duration: var(--p-floodlight-animation-duration, 2s);
            position: relative;
            display: block;
            overflow: hidden;
            isolation: isolate;
            background: var(--floodlight-background);
            color: var(--floodlight-color);
        }
        .p-floodlight-side {
            position: absolute;
            top: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            opacity: 0;
            z-index: 1;
        }
        .p-floodlight-left {
            left: 0;
            transform: translate(-72%, -62%) scale(0.5);
        }
        .p-floodlight-right {
            right: 0;
            transform: translate(72%, -62%) scale(0.5);
        }
        .p-floodlight-static {
            opacity: 1;
            transform: translate(-5%, -5%);
        }
        .p-floodlight-play.p-floodlight-left {
            animation: p-floodlight-in-left var(--floodlight-animation-duration) ease 0.75s 1 forwards;
        }
        .p-floodlight-play.p-floodlight-right {
            animation: p-floodlight-in-right var(--floodlight-animation-duration) ease 0.75s 1 forwards;
        }
        .p-floodlight-beam {
            position: absolute;
            top: 0;
            height: 150%;
            pointer-events: none;
        }
        .p-floodlight-main {
            width: var(--floodlight-beams-width);
            background: var(--floodlight-beams-first);
        }
        .p-floodlight-small1 {
            width: calc(var(--floodlight-beams-width) / 2);
            background: var(--floodlight-beams-second);
        }
        .p-floodlight-small2 {
            width: calc(var(--floodlight-beams-width) / 2);
            background: var(--floodlight-beams-third);
        }
        .p-floodlight-left .p-floodlight-beam {
            left: 0;
        }
        .p-floodlight-left .p-floodlight-main {
            transform: translateY(-10%) rotate(calc(-1 * var(--floodlight-beams-rotation)));
        }
        .p-floodlight-left .p-floodlight-small1 {
            transform: rotate(calc(-1 * var(--floodlight-beams-rotation))) translate(145%, -40%);
        }
        .p-floodlight-left .p-floodlight-small2 {
            transform: rotate(calc(-1 * var(--floodlight-beams-rotation))) translate(60%, -40%);
        }
        .p-floodlight-right .p-floodlight-beam {
            right: 0;
        }
        .p-floodlight-right .p-floodlight-main {
            transform: translateY(-10%) rotate(var(--floodlight-beams-rotation));
        }
        .p-floodlight-right .p-floodlight-small1 {
            transform: rotate(var(--floodlight-beams-rotation)) translate(-100%, -40%);
        }
        .p-floodlight-right .p-floodlight-small2 {
            transform: rotate(var(--floodlight-beams-rotation)) translate(-25%, -20%);
        }
        @keyframes p-floodlight-in-left {
            from {
                opacity: 0;
                transform: translate(-72%, -62%) scale(0.5);
            }
            to {
                opacity: 1;
                transform: translate(5%, -5%) scale(1);
            }
        }
        @keyframes p-floodlight-in-right {
            from {
                opacity: 0;
                transform: translate(72%, -62%) scale(0.5);
            }
            to {
                opacity: 1;
                transform: translate(-5%, -5%) scale(1);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-floodlight-side {
                opacity: 1;
                animation: none !important;
                transform: translate(-5%, -5%);
            }
        }
    `;
}

/**
 *
 * Floodlight is a pair of angled stage-light beams, animated with CSS.
 *
 * [Live Demo](https://optimus.openng.org/effects/floodlight/)
 *
 * @module floodlightstyle
 *
 */
export enum FloodlightClasses {
    /**
     * Class name of the root element
     */
    root = 'p-floodlight',
    /**
     * Class name of each of the two sides that carry the beams
     */
    side = 'p-floodlight-side',
    /**
     * Class name of each beam
     */
    beam = 'p-floodlight-beam'
}
export interface FloodlightStyle extends BaseStyle {}
