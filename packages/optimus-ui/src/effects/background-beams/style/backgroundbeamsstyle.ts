import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-backgroundbeams',
    background: 'p-backgroundbeams-bg',
    svg: 'p-backgroundbeams-svg',
    path: 'p-backgroundbeams-path'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-backgroundbeams-background`, `--p-backgroundbeams-beam-color`, `--p-backgroundbeams-pulse-first`, `--p-backgroundbeams-pulse-second`, `--p-backgroundbeams-pulse-third`.
 */
@Injectable()
export class BackgroundBeamsStyle extends BaseStyle {
    name = 'backgroundbeams';

    classes = classes;

    style = /*css*/ `
        .p-backgroundbeams {
            --bb-path: var(--p-backgroundbeams-beam-color, color-mix(in srgb, var(--p-content-color, #000) 15%, transparent));
            --bb-first: var(--p-backgroundbeams-pulse-first, #18ccfc);
            --bb-second: var(--p-backgroundbeams-pulse-second, #6344f5);
            --bb-third: var(--p-backgroundbeams-pulse-third, #ae48ff);
            position: relative;
            display: block;
            overflow: hidden;
            background: var(--p-backgroundbeams-background, transparent);
        }
        .p-backgroundbeams-bg {
            position: absolute;
            top: 0;
            left: 0;
            width: 150%;
            height: 120%;
            pointer-events: none;
        }
        .p-backgroundbeams-svg {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
        .p-backgroundbeams-path {
            stroke: var(--bb-path);
        }
        .p-backgroundbeams-stop-first {
            stop-color: var(--bb-first);
        }
        .p-backgroundbeams-stop-second {
            stop-color: var(--bb-second);
        }
        .p-backgroundbeams-stop-third {
            stop-color: var(--bb-third);
        }
    `;
}

/**
 *
 * Background Beams effect, thin curved lines with light pulses running along them.
 *
 * [Live Demo](https://optimus.openng.org/effects/background-beams/)
 *
 * @module backgroundbeamsstyle
 *
 */
export enum BackgroundBeamsClasses {
    /**
     * Class name of the root element
     */
    root = 'p-backgroundbeams',
    /**
     * Class name of the layer that holds the beams
     */
    background = 'p-backgroundbeams-bg',
    /**
     * Class name of the SVG that draws the beams
     */
    svg = 'p-backgroundbeams-svg',
    /**
     * Class name of a beam line
     */
    path = 'p-backgroundbeams-path'
}
export interface BackgroundBeamsStyle extends BaseStyle {}
