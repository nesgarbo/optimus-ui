import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-dotted-map',
    canvas: 'p-dotted-map-canvas'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-dotted-map-line-color`, `--p-dotted-map-map-color`, `--p-dotted-map-background`.
 */
@Injectable()
export class DottedMapStyle extends BaseStyle {
    name = 'dottedMap';

    classes = classes;

    style = /*css*/ `
        .p-dotted-map {
            --dotted-map-line: var(--p-dotted-map-line-color, var(--p-sky-500, #0ea5e9));
            --dotted-map-land: var(--p-dotted-map-map-color, color-mix(in srgb, var(--p-text-color, #000) 40%, transparent));
            --dotted-map-background: var(--p-dotted-map-background, transparent);
            display: block;
            position: relative;
            aspect-ratio: 2 / 1;
        }
        .p-dotted-map-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
    `;
}

/**
 *
 * Dotted Map is a dotted world map with animated connection lines, drawn on a Canvas2D.
 *
 * [Live Demo](https://optimus.openng.org/effects/dotted-map/)
 *
 * @module dottedmapstyle
 *
 */
export enum DottedMapClasses {
    /**
     * Class name of the root element
     */
    root = 'p-dotted-map',
    /**
     * Class name of the canvas the map is drawn on
     */
    canvas = 'p-dotted-map-canvas'
}
export interface DottedMapStyle extends BaseStyle {}
