import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-electric-border',
    svg: 'p-electric-border-svg',
    layers: 'p-electric-border-layers',
    stroke: 'p-electric-border-stroke',
    glowInner: 'p-electric-border-glow-inner',
    glowOuter: 'p-electric-border-glow-outer',
    backgroundGlow: 'p-electric-border-background-glow',
    content: 'p-electric-border-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-electric-border-color`, `--p-electric-border-border-width`.
 */
@Injectable()
export class ElectricBorderStyle extends BaseStyle {
    name = 'electricBorder';

    classes = classes;

    style = /*css*/ `
        .p-electric-border {
            --electric-border-color: var(--p-electric-border-color, var(--p-violet-500, #9e27ff));
            --electric-border-width: var(--p-electric-border-border-width, 2px);
            position: relative;
            display: block;
            border-radius: inherit;
            isolation: isolate;
        }
        .p-electric-border-svg {
            position: fixed;
            left: -10000px;
            top: -10000px;
            width: 10px;
            height: 10px;
            opacity: 0.001;
            pointer-events: none;
        }
        .p-electric-border-content {
            position: relative;
            border-radius: inherit;
            z-index: 1;
        }
        .p-electric-border-layers {
            position: absolute;
            inset: 0;
            border-radius: inherit;
            pointer-events: none;
            z-index: 2;
        }
        .p-electric-border-layers > div {
            position: absolute;
            inset: 0;
            border-radius: inherit;
            box-sizing: border-box;
            pointer-events: none;
        }
        .p-electric-border-stroke {
            border: var(--electric-border-width) solid var(--electric-border-color);
        }
        .p-electric-border-glow-inner {
            border: var(--electric-border-width) solid color-mix(in srgb, var(--electric-border-color) 60%, transparent);
            opacity: 0.5;
            filter: blur(calc(0.5px + var(--electric-border-width) * 0.25));
        }
        .p-electric-border-glow-outer {
            border: var(--electric-border-width) solid var(--electric-border-color);
            opacity: 0.5;
            filter: blur(calc(2px + var(--electric-border-width) * 0.5));
        }
        .p-electric-border-background-glow {
            z-index: -1;
            transform: scale(1.08);
            filter: blur(32px);
            opacity: 0.3;
            background: linear-gradient(-30deg, var(--electric-border-color), transparent, var(--electric-border-color));
        }
    `;
}

/**
 *
 * Electric Border is a crackling border distorted by an animated SVG turbulence filter.
 *
 * [Live Demo](https://optimus.openng.org/effects/electric-border/)
 *
 * @module electricborderstyle
 *
 */
export enum ElectricBorderClasses {
    /**
     * Class name of the root element
     */
    root = 'p-electric-border',
    /**
     * Class name of the hidden SVG that holds the filter
     */
    svg = 'p-electric-border-svg',
    /**
     * Class name of the element that wraps the border layers
     */
    layers = 'p-electric-border-layers',
    /**
     * Class name of the distorted border stroke
     */
    stroke = 'p-electric-border-stroke',
    /**
     * Class name of the inner glow layer
     */
    glowInner = 'p-electric-border-glow-inner',
    /**
     * Class name of the outer glow layer
     */
    glowOuter = 'p-electric-border-glow-outer',
    /**
     * Class name of the blurred glow behind the content
     */
    backgroundGlow = 'p-electric-border-background-glow',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-electric-border-content'
}
export interface ElectricBorderStyle extends BaseStyle {}
