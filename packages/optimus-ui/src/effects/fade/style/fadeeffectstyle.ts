import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-fade',
    content: ({ instance }: { instance: { shown: () => boolean } }) => ['p-fade-content', { 'p-fade-visible': instance.shown() }]
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-fade-duration`, `--p-fade-easing`.
 */
@Injectable()
export class FadeEffectStyle extends BaseStyle {
    name = 'fade';

    classes = classes;

    style = /*css*/ `
        .p-fade {
            --fade-duration: var(--p-fade-duration, 0.5s);
            --fade-easing: var(--p-fade-easing, ease-in-out);
            display: block;
        }
        .p-fade-content {
            opacity: 0;
            transition:
                opacity var(--fade-duration) var(--fade-easing),
                transform var(--fade-duration) var(--fade-easing);
        }
        .p-fade-content[data-direction='up'] {
            transform: translateY(100%);
        }
        .p-fade-content[data-direction='down'] {
            transform: translateY(-100%);
        }
        .p-fade-content[data-direction='left'] {
            transform: translateX(-100%);
        }
        .p-fade-content[data-direction='right'] {
            transform: translateX(100%);
        }
        .p-fade-content.p-fade-visible {
            opacity: 1;
            transform: none !important;
        }
        @media (prefers-reduced-motion: reduce) {
            .p-fade-content {
                opacity: 1;
                transform: none !important;
                transition: none;
            }
        }
    `;
}

/**
 *
 * Fade fades its content in, with an optional slide, when it enters the viewport.
 *
 * [Live Demo](https://optimus.openng.org/effects/fade/)
 *
 * @module fadeeffectstyle
 *
 */
export enum FadeEffectClasses {
    /**
     * Class name of the root element
     */
    root = 'p-fade',
    /**
     * Class name of the element that fades and slides
     */
    content = 'p-fade-content',
    /**
     * Class name of the content once it is visible
     */
    visible = 'p-fade-visible'
}
export interface FadeEffectStyle extends BaseStyle {}
