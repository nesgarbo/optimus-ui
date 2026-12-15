import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-dotpattern',
    pattern: 'p-dotpattern-bg'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-dotpattern-background`, `--p-dotpattern-dot-color`, `--p-dotpattern-dot-gap`, `--p-dotpattern-dot-radius`, `--p-dotpattern-fade-radius`.
 */
@Injectable()
export class DotpatternStyle extends BaseStyle {
    name = 'dotpattern';

    classes = classes;

    style = /*css*/ `
        .p-dotpattern {
            --dp-color: var(--p-dotpattern-dot-color, color-mix(in srgb, var(--p-surface-400, #a3a3a3) 80%, transparent));
            --dp-gap: var(--p-dotpattern-dot-gap, 16px);
            --dp-radius: var(--p-dotpattern-dot-radius, 1px);
            --dp-fade: var(--p-dotpattern-fade-radius, 500px);
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-dotpattern-background, transparent);
        }
        .p-dotpattern-bg {
            position: absolute;
            inset: 0;
            pointer-events: none;
            background-image: radial-gradient(circle, var(--dp-color) var(--dp-radius), transparent var(--dp-radius));
            background-size: var(--dp-gap) var(--dp-gap);
            mask-image: radial-gradient(var(--dp-fade) circle at center, #fff, transparent);
        }
    `;
}

/**
 *
 * Dot Pattern effect, dotted background with a radial fade.
 *
 * [Live Demo](https://optimus.openng.org/effects/dotpattern/)
 *
 * @module dotpatternstyle
 *
 */
export enum DotpatternClasses {
    /**
     * Class name of the root element
     */
    root = 'p-dotpattern',
    /**
     * Class name of the layer that draws the dots
     */
    pattern = 'p-dotpattern-bg'
}
export interface DotpatternStyle extends BaseStyle {}
