import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-connection-beam',
    svg: 'p-connection-beam-svg',
    path: 'p-connection-beam-path',
    beam: 'p-connection-beam-beam'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-connection-beam-path-color`, `--p-connection-beam-path-opacity`,
 * `--p-connection-beam-gradient-start`, `--p-connection-beam-gradient-stop`.
 */
@Injectable()
export class ConnectionBeamStyle extends BaseStyle {
    name = 'connectionBeam';

    classes = classes;

    style = /*css*/ `
        .p-connection-beam {
            --connection-beam-path-color: var(--p-connection-beam-path-color, var(--p-surface-500, gray));
            --connection-beam-path-opacity: var(--p-connection-beam-path-opacity, 0.2);
            --connection-beam-start: var(--p-connection-beam-gradient-start, var(--p-orange-400, #ffaa40));
            --connection-beam-stop: var(--p-connection-beam-gradient-stop, var(--p-violet-500, #9c40ff));
            position: relative;
            display: block;
        }
        .p-connection-beam-svg {
            position: absolute;
            inset: 0;
            pointer-events: none;
            transform: translateZ(0);
        }
        .p-connection-beam-path {
            stroke: var(--connection-beam-path-color);
            stroke-opacity: var(--connection-beam-path-opacity);
        }
    `;
}

/**
 *
 * Connection Beam is an animated beam of light travelling along a path between two elements.
 *
 * [Live Demo](https://optimus.openng.org/effects/connection-beam/)
 *
 * @module connectionbeamstyle
 *
 */
export enum ConnectionBeamClasses {
    /**
     * Class name of the root element
     */
    root = 'p-connection-beam',
    /**
     * Class name of the SVG the paths are drawn in
     */
    svg = 'p-connection-beam-svg',
    /**
     * Class name of the static path under the beam
     */
    path = 'p-connection-beam-path',
    /**
     * Class name of the path that carries the animated gradient
     */
    beam = 'p-connection-beam-beam'
}
export interface ConnectionBeamStyle extends BaseStyle {}
