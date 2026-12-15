import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-scrollbar', { 'p-scrollbar-autohide': instance.autoHide() }],
    viewport: ({ instance }) => ['p-scrollbar-viewport', { 'p-scrollbar-x': instance.horizontal() }],
    content: 'p-scrollbar-content',
    track: ({ instance }) => ['p-scrollbar-track', { 'p-scrollbar-track-horizontal': instance.horizontal(), 'p-scrollbar-shown': instance.shown() || instance.dragging() }],
    thumb: ({ instance }) => ['p-scrollbar-thumb', { 'p-scrollbar-dragging': instance.dragging() }]
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-scrollbar-thumb-background`, `--p-scrollbar-thumb-hover-background`, `--p-scrollbar-thumb-border-radius`, `--p-scrollbar-track-width`.
 */
@Injectable()
export class ScrollbarStyle extends BaseStyle {
    name = 'scrollbar';

    classes = classes;

    style = /*css*/ `
        .p-scrollbar {
            --scrollbar-thumb: var(--p-scrollbar-thumb-background, color-mix(in srgb, currentColor 40%, transparent));
            --scrollbar-thumb-hover: var(--p-scrollbar-thumb-hover-background, color-mix(in srgb, currentColor 60%, transparent));
            --scrollbar-thumb-radius: var(--p-scrollbar-thumb-border-radius, 999px);
            --scrollbar-width: var(--p-scrollbar-track-width, 0.5rem);
            position: relative;
            display: block;
            overflow: hidden;
        }
        .p-scrollbar-viewport {
            height: 100%;
            overflow-y: auto;
            overflow-x: hidden;
            scrollbar-width: none;
            overscroll-behavior: contain;
        }
        .p-scrollbar-viewport::-webkit-scrollbar {
            display: none;
        }
        .p-scrollbar-x {
            overflow-x: auto;
            overflow-y: hidden;
        }
        .p-scrollbar-track {
            position: absolute;
            top: 2px;
            bottom: 2px;
            right: 2px;
            width: var(--scrollbar-width);
            opacity: 1;
            transition: opacity 0.2s;
        }
        .p-scrollbar-track-horizontal {
            top: auto;
            left: 2px;
            right: 2px;
            bottom: 2px;
            width: auto;
            height: var(--scrollbar-width);
        }
        .p-scrollbar-autohide .p-scrollbar-track:not(.p-scrollbar-shown) {
            opacity: 0;
        }
        .p-scrollbar-thumb {
            width: 100%;
            height: 100%;
            border-radius: var(--scrollbar-thumb-radius);
            background: var(--scrollbar-thumb);
            cursor: grab;
            touch-action: none;
        }
        .p-scrollbar-track-horizontal .p-scrollbar-thumb {
            width: auto;
        }
        .p-scrollbar-thumb:hover,
        .p-scrollbar-dragging {
            background: var(--scrollbar-thumb-hover);
        }
        .p-scrollbar-dragging {
            cursor: grabbing;
        }
        @media (prefers-reduced-motion: reduce) {
            .p-scrollbar-track {
                transition: none;
            }
        }
    `;
}

/**
 *
 * Scrollbar is a scroll container with a custom overlay scrollbar.
 *
 * [Live Demo](https://optimus.openng.org/effects/scrollbar/)
 *
 * @module scrollbarstyle
 *
 */
export enum ScrollbarClasses {
    /**
     * Class name of the root element
     */
    root = 'p-scrollbar',
    /**
     * Class name of the native scrolling element
     */
    viewport = 'p-scrollbar-viewport',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-scrollbar-content',
    /**
     * Class name of the scrollbar track
     */
    track = 'p-scrollbar-track',
    /**
     * Class name of the draggable thumb
     */
    thumb = 'p-scrollbar-thumb'
}
export interface ScrollbarStyle extends BaseStyle {}
