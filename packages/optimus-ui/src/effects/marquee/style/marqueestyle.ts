import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-marquee', { 'p-marquee-vertical': instance.vertical(), 'p-marquee-fade': instance.fade(), 'p-marquee-draggable': instance.draggable() }],
    track: 'p-marquee-track',
    group: 'p-marquee-group'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-marquee-gap`, `--p-marquee-fade-size`.
 */
@Injectable()
export class MarqueeStyle extends BaseStyle {
    name = 'marquee';

    classes = classes;

    style = /*css*/ `
        .p-marquee {
            --marquee-gap: var(--p-marquee-gap, 1rem);
            --marquee-fade-size: var(--p-marquee-fade-size, 10%);
            display: block;
            overflow: hidden;
            position: relative;
        }
        .p-marquee-track {
            display: flex;
            width: max-content;
            gap: var(--marquee-gap);
        }
        .p-marquee-vertical .p-marquee-track {
            height: max-content;
        }
        .p-marquee-group {
            display: flex;
            flex-shrink: 0;
            min-width: 100%;
            gap: var(--marquee-gap);
            align-items: center;
            justify-content: space-around;
        }
        .p-marquee-vertical .p-marquee-track,
        .p-marquee-vertical .p-marquee-group {
            flex-direction: column;
        }
        .p-marquee-vertical .p-marquee-group {
            min-width: 0;
            min-height: 100%;
        }
        .p-marquee-fade {
            mask-image: linear-gradient(to right, transparent, #000 var(--marquee-fade-size), #000 calc(100% - var(--marquee-fade-size)), transparent);
        }
        .p-marquee-fade.p-marquee-vertical {
            mask-image: linear-gradient(to bottom, transparent, #000 var(--marquee-fade-size), #000 calc(100% - var(--marquee-fade-size)), transparent);
        }
        .p-marquee-draggable {
            cursor: grab;
            touch-action: pan-y;
            user-select: none;
        }
        .p-marquee-draggable.p-marquee-vertical {
            touch-action: pan-x;
        }
        .p-marquee-draggable:active {
            cursor: grabbing;
        }
    `;
}

/**
 *
 * Marquee is an infinite scrolling strip of items.
 *
 * [Live Demo](https://optimus.openng.org/effects/marquee/)
 *
 * @module marqueestyle
 *
 */
export enum MarqueeClasses {
    /**
     * Class name of the root element
     */
    root = 'p-marquee',
    /**
     * Class name of the element that holds the repeated groups
     */
    track = 'p-marquee-track',
    /**
     * Class name of one repeated group of items
     */
    group = 'p-marquee-group'
}
export interface MarqueeStyle extends BaseStyle {}
