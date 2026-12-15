import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-spotlight',
    light: 'p-spotlight-light'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-spotlight-background`, `--p-spotlight-light-color`, `--p-spotlight-light-opacity`, `--p-spotlight-light-duration`.
 */
@Injectable()
export class SpotlightStyle extends BaseStyle {
    name = 'spotlight';

    classes = classes;

    style = /*css*/ `
        .p-spotlight {
            --sl-color: var(--p-spotlight-light-color, var(--p-content-color, #ffffff));
            --sl-opacity: var(--p-spotlight-light-opacity, 0.21);
            --sl-duration: var(--p-spotlight-light-duration, 2s);
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-spotlight-background, transparent);
        }
        .p-spotlight-light {
            position: absolute;
            z-index: 1;
            top: -40%;
            left: -28%;
            width: 100%;
            height: 100%;
            pointer-events: none;
            background: radial-gradient(ellipse 50% 7% at 50% 50%, color-mix(in srgb, var(--sl-color) calc(var(--sl-opacity) * 100%), transparent), transparent 100%);
            transform: rotate(-35deg) scale(2.2);
            transform-origin: 50% 50%;
        }
        .p-spotlight-light.p-spotlight-animate {
            opacity: 0;
            transform: translate(-72%, -62%) rotate(-35deg) scale(1.1);
        }
        .p-spotlight-light.p-spotlight-animate.p-spotlight-in {
            opacity: 1;
            transform: rotate(-35deg) scale(2.2);
            transition:
                opacity var(--sl-duration) ease 0.75s,
                transform var(--sl-duration) ease 0.75s;
        }
        @media (prefers-reduced-motion: reduce) {
            .p-spotlight-light.p-spotlight-animate {
                opacity: 1;
                transform: rotate(-35deg) scale(2.2);
                transition: none;
            }
        }
    `;
}

/**
 *
 * Spotlight effect, a soft spotlight beam that eases in when it scrolls into view.
 *
 * [Live Demo](https://optimus.openng.org/effects/spotlight/)
 *
 * @module spotlightstyle
 *
 */
export enum SpotlightClasses {
    /**
     * Class name of the root element
     */
    root = 'p-spotlight',
    /**
     * Class name of the beam of light
     */
    light = 'p-spotlight-light'
}
export interface SpotlightStyle extends BaseStyle {}
