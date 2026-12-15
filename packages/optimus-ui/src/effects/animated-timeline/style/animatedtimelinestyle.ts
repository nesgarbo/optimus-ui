import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-animated-timeline', { 'p-animated-timeline-right': instance.orientation() === 'right' }],
    line: 'p-animated-timeline-line',
    lineFill: 'p-animated-timeline-line-fill'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-animatedtimeline-gap`, `--p-animatedtimeline-sticky-top`, `--p-animatedtimeline-gradient-start|end`,
 * `--p-animatedtimeline-path-color`, `--p-animatedtimeline-circle-background`,
 * `--p-animatedtimeline-title-font-size`, `--p-animatedtimeline-title-font-weight`.
 */
@Injectable()
export class AnimatedTimelineStyle extends BaseStyle {
    name = 'animatedtimeline';

    classes = classes;

    style = /*css*/ `
        .p-animated-timeline {
            --timeline-gradient-start: var(--p-animatedtimeline-gradient-start, var(--p-blue-500, #3b82f6));
            --timeline-gradient-end: var(--p-animatedtimeline-gradient-end, #7f00ff);
            --timeline-path-color: var(--p-animatedtimeline-path-color, rgb(148 163 184 / 0.35));
            --timeline-gap: var(--p-animatedtimeline-gap, 4rem);
            --timeline-title-top: var(--p-animatedtimeline-sticky-top, 6rem);
            position: relative;
            display: flex;
            flex-direction: column;
            gap: var(--timeline-gap);
            container-type: inline-size;
            padding-block: 2rem;
            timeline-scope: --p-animated-timeline;
            view-timeline: --p-animated-timeline block;
        }
        .p-animated-timeline-line {
            position: absolute;
            top: 0;
            bottom: 0;
            left: 1.25rem;
            width: 2px;
            margin-left: -1px;
            border-radius: 2px;
            background: var(--timeline-path-color);
            mask-image: linear-gradient(to bottom, transparent, #000 6%, #000 94%, transparent);
            overflow: hidden;
            pointer-events: none;
        }
        .p-animated-timeline-right .p-animated-timeline-line {
            left: auto;
            right: 1.25rem;
            margin-left: 0;
            margin-right: -1px;
        }
        .p-animated-timeline-line-fill {
            display: block;
            width: 100%;
            height: 100%;
            transform-origin: top;
            background: linear-gradient(to bottom, var(--timeline-gradient-end), var(--timeline-gradient-start));
            transform: scaleY(1);
        }
        @supports (animation-timeline: view()) {
            .p-animated-timeline-line-fill {
                transform: scaleY(0);
                animation: p-animated-timeline-fill linear both;
                animation-timeline: --p-animated-timeline;
                animation-range: cover 20% cover 85%;
            }
        }
        @keyframes p-animated-timeline-fill {
            to {
                transform: scaleY(1);
            }
        }
        .p-animated-timeline-right {
            text-align: end;
        }
        @media (prefers-reduced-motion: reduce) {
            .p-animated-timeline-line-fill {
                animation: none;
                transform: scaleY(1);
            }
        }
    `;
}

/**
 *
 * AnimatedTimeline is a vertical timeline whose line fills in as you scroll.
 *
 * [Live Demo](https://optimus.openng.org/effects/animated-timeline/)
 *
 * @module animatedtimelinestyle
 *
 */
export enum AnimatedTimelineClasses {
    /**
     * Class name of the root element
     */
    root = 'p-animated-timeline',
    /**
     * Class name of the line
     */
    line = 'p-animated-timeline-line',
    /**
     * Class name of the part of the line that fills in while scrolling
     */
    lineFill = 'p-animated-timeline-line-fill'
}
export interface AnimatedTimelineStyle extends BaseStyle {}
