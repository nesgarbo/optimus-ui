import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-lamp',
    cone: 'p-lamp-cone',
    inner: 'p-lamp-inner',
    outer: 'p-lamp-outer',
    bottom: 'p-lamp-bottom',
    glowLarge: 'p-lamp-glow-big',
    glowSmall: 'p-lamp-glow-small',
    line: 'p-lamp-line',
    top: 'p-lamp-top'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-lamp-background`, `--p-lamp-color`, `--p-lamp-light-color`.
 */
@Injectable()
export class LampStyle extends BaseStyle {
    name = 'lamp';

    classes = classes;

    style = /*css*/ `
        .p-lamp {
            --lamp-bg: var(--p-lamp-background, var(--p-content-background, #020617));
            --lamp-color: var(--p-lamp-light-color, var(--p-cyan-400, #22d3ee));
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            background: var(--lamp-bg);
            color: var(--p-lamp-color, var(--p-content-color, inherit));
            isolation: isolate;
        }
        .p-lamp > div {
            pointer-events: none;
        }
        .p-lamp-cone {
            position: absolute;
            height: 14rem;
            width: 50%;
            opacity: 0.9;
        }
        .p-lamp-left {
            right: 50%;
            background-image: conic-gradient(from 70deg at center top, var(--lamp-color), transparent, transparent);
        }
        .p-lamp-right {
            left: 50%;
            background-image: conic-gradient(from 290deg at center top, transparent, transparent, var(--lamp-color));
        }
        .p-lamp-inner {
            position: absolute;
            width: 100%;
            height: 10rem;
            bottom: 0;
            z-index: 20;
            background: var(--lamp-bg);
            mask-image: linear-gradient(0deg, #fff, transparent);
        }
        .p-lamp-outer {
            position: absolute;
            width: 16.67%;
            height: 100%;
            bottom: 0;
            z-index: 20;
            background: var(--lamp-bg);
        }
        .p-lamp-inner.p-lamp-l,
        .p-lamp-outer.p-lamp-l {
            left: 0;
        }
        .p-lamp-inner.p-lamp-r,
        .p-lamp-outer.p-lamp-r {
            right: 0;
        }
        .p-lamp-outer.p-lamp-l {
            mask-image: linear-gradient(90deg, #fff, transparent);
        }
        .p-lamp-outer.p-lamp-r {
            mask-image: linear-gradient(270deg, #fff, transparent);
        }
        .p-lamp-bottom {
            position: absolute;
            top: 50%;
            height: 12rem;
            width: 100%;
            background: var(--lamp-bg);
            transform: translate(0, 3rem) scaleX(1.5);
            filter: blur(40px);
        }
        .p-lamp-glow-big {
            position: absolute;
            z-index: 50;
            height: 9rem;
            width: 43.75%;
            transform: translateY(-50%);
            border-radius: 50%;
            background: var(--lamp-color);
            opacity: 0.4;
            filter: blur(64px);
        }
        .p-lamp-glow-small {
            position: absolute;
            z-index: 30;
            height: 9rem;
            width: 25%;
            transform: translateY(-6rem);
            border-radius: 50%;
            background: var(--lamp-color);
            filter: blur(40px);
        }
        .p-lamp-line {
            position: absolute;
            z-index: 50;
            height: 0.125rem;
            width: 50%;
            transform: translateY(-7rem);
            background: var(--lamp-color);
        }
        .p-lamp-top {
            position: absolute;
            z-index: 40;
            height: 11rem;
            width: 100%;
            transform: translateY(-12.5rem);
            background: var(--lamp-bg);
        }
        .p-lamp > :not(div[aria-hidden]) {
            position: relative;
            z-index: 60;
        }
    `;
}

/**
 *
 * Lamp effect, a glowing lamp light cone, pure CSS.
 *
 * [Live Demo](https://optimus.openng.org/effects/lamp/)
 *
 * @module lampstyle
 *
 */
export enum LampClasses {
    /**
     * Class name of the root element
     */
    root = 'p-lamp',
    /**
     * Class name of a light cone
     */
    cone = 'p-lamp-cone',
    /**
     * Class name of the inner edge mask of a cone
     */
    inner = 'p-lamp-inner',
    /**
     * Class name of the outer edge mask of a cone
     */
    outer = 'p-lamp-outer',
    /**
     * Class name of the blurred bottom shade
     */
    bottom = 'p-lamp-bottom',
    /**
     * Class name of the large glow
     */
    glowLarge = 'p-lamp-glow-big',
    /**
     * Class name of the small glow
     */
    glowSmall = 'p-lamp-glow-small',
    /**
     * Class name of the bright line
     */
    line = 'p-lamp-line',
    /**
     * Class name of the top cover
     */
    top = 'p-lamp-top'
}
export interface LampStyle extends BaseStyle {}
