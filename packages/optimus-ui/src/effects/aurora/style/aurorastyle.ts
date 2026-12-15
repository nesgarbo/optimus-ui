import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-aurora',
    canvas: 'p-aurora-canvas',
    content: 'p-aurora-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-aurora-background`, `--p-aurora-color` (text), `--p-aurora-bands-first`, `--p-aurora-bands-second`, `--p-aurora-bands-third`.
 */
@Injectable()
export class AuroraStyle extends BaseStyle {
    name = 'aurora';

    classes = classes;

    style = /*css*/ `
        .p-aurora {
            --aurora-color-1: var(--p-aurora-bands-first, var(--p-blue-500, #3b82f6));
            --aurora-color-2: var(--p-aurora-bands-second, var(--p-cyan-400, #22d3ee));
            --aurora-color-3: var(--p-aurora-bands-third, var(--p-purple-500, #a855f7));
            position: relative;
            display: block;
            overflow: hidden;
            isolation: isolate;
            background: var(--p-aurora-background, var(--p-content-background, transparent));
            color: var(--p-aurora-color, var(--p-content-color, inherit));
        }
        .p-aurora-canvas {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            z-index: -1;
            pointer-events: none;
        }
        .p-aurora-content {
            position: relative;
        }
    `;
}

/**
 *
 * Aurora is an animated gradient background drawn with a shader.
 *
 * [Live Demo](https://optimus.openng.org/effects/aurora/)
 *
 * @module aurorastyle
 *
 */
export enum AuroraClasses {
    /**
     * Class name of the root element
     */
    root = 'p-aurora',
    /**
     * Class name of the canvas the effect is drawn on
     */
    canvas = 'p-aurora-canvas',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-aurora-content'
}
export interface AuroraStyle extends BaseStyle {}
