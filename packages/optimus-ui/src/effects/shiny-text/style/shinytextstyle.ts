import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-shiny-text', { 'p-shiny-text-off': instance.disabled() }]
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-shiny-text-color`, `--p-shiny-text-shimmer-color`.
 */
@Injectable()
export class ShinyTextStyle extends BaseStyle {
    name = 'shinyText';

    classes = classes;

    style = /*css*/ `
        .p-shiny-text {
            --shiny-text-color: var(--p-shiny-text-color, var(--p-text-muted-color, #9ca3af));
            --shiny-text-shimmer: var(--p-shiny-text-shimmer-color, var(--p-surface-0, #fff));
            display: inline-block;
            color: transparent;
            -webkit-text-fill-color: transparent;
            background:
                linear-gradient(110deg, transparent calc(50% - var(--shiny-text-width, 20%) / 2), var(--shiny-text-shimmer) 50%, transparent calc(50% + var(--shiny-text-width, 20%) / 2)) 150% 0 / 250% 100% no-repeat,
                var(--shiny-text-color);
            -webkit-background-clip: text;
            background-clip: text;
            animation: p-shiny-text-sweep var(--shiny-text-duration, 3s) linear infinite;
        }
        .p-shiny-text-off {
            animation: none;
        }
        @keyframes p-shiny-text-sweep {
            0% {
                background-position:
                    150% 0,
                    0 0;
            }
            70%,
            100% {
                background-position:
                    -50% 0,
                    0 0;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-shiny-text {
                animation: none;
            }
        }
    `;
}

/**
 *
 * Shiny Text shows text with a light sweep passing over it.
 *
 * [Live Demo](https://optimus.openng.org/effects/shiny-text/)
 *
 * @module shinytextstyle
 *
 */
export enum ShinyTextClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-shiny-text'
}
export interface ShinyTextStyle extends BaseStyle {}
