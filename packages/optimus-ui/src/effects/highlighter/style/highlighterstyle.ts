import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-highlighter', { 'p-highlighter-on': instance.on(), 'p-highlighter-shape': instance.paths().length > 0 }],
    svg: 'p-highlighter-svg',
    path: 'p-highlighter-path'
};

/**
 * Tokens (all optional, set them on the element or an ancestor): `--p-highlighter-color`.
 */
@Injectable()
export class HighlighterStyle extends BaseStyle {
    name = 'highlighter';

    classes = classes;

    style = /*css*/ `
        .p-highlighter {
            --highlighter-color: var(--p-highlighter-color, var(--p-yellow-300, #fde047));
            position: relative;
            padding: 0 var(--highlighter-pad, 2px);
            -webkit-box-decoration-break: clone;
            box-decoration-break: clone;
            background: linear-gradient(var(--highlighter-color), var(--highlighter-color)) no-repeat 0 100% / 0% 0%;
            transition: background-size var(--highlighter-duration, 600ms) ease-out;
        }
        .p-highlighter[data-action='highlight'].p-highlighter-on {
            background-size: 100% 100%;
        }
        .p-highlighter[data-action='underline'] {
            background-position: 0 100%;
        }
        .p-highlighter[data-action='underline'].p-highlighter-on {
            background-size: 100% var(--highlighter-stroke, 2px);
        }
        .p-highlighter[data-action='strike-through'] {
            background-position: 0 55%;
        }
        .p-highlighter[data-action='strike-through'].p-highlighter-on {
            background-size: 100% var(--highlighter-stroke, 2px);
        }
        .p-highlighter-shape {
            display: inline-block;
            background: none;
            padding: var(--highlighter-pad, 2px) calc(var(--highlighter-pad, 2px) + 4px);
        }
        .p-highlighter-svg {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            overflow: visible;
            pointer-events: none;
            clip-path: inset(-10% 100% -10% -10%);
            transition: clip-path var(--highlighter-duration, 600ms) ease-out;
        }
        .p-highlighter-svg path {
            stroke: var(--highlighter-color);
            stroke-width: var(--highlighter-stroke, 2px);
        }
        .p-highlighter-on .p-highlighter-svg {
            clip-path: inset(-10% -10% -10% -10%);
        }
        @media (prefers-reduced-motion: reduce) {
            .p-highlighter,
            .p-highlighter-svg {
                transition: none;
            }
        }
    `;
}

/**
 *
 * Highlighter draws a marker style annotation around inline text.
 *
 * [Live Demo](https://optimus.openng.org/effects/highlighter/)
 *
 * @module highlighterstyle
 *
 */
export enum HighlighterClasses {
    /**
     * Class name of the root element.
     */
    root = 'p-highlighter',
    /**
     * Class name of the SVG that draws box, circle, crossed-off and bracket shapes.
     */
    svg = 'p-highlighter-svg',
    /**
     * Class name of each stroke of the SVG shape.
     */
    path = 'p-highlighter-path'
}
export interface HighlighterStyle extends BaseStyle {}
