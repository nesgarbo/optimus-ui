import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-animated-timeline-entry',
    header: 'p-animated-timeline-entry-header',
    circle: 'p-animated-timeline-circle',
    circleCore: 'p-animated-timeline-circle-core',
    title: 'p-animated-timeline-entry-title',
    content: 'p-animated-timeline-entry-content'
};

/** Styles of one entry. Colors, spacing and title tokens come from the `animatedtimeline` design tokens. */
@Injectable()
export class AnimatedTimelineEntryStyle extends BaseStyle {
    name = 'animatedtimelineentry';

    classes = classes;

    style = /*css*/ `
        .p-animated-timeline-entry {
            display: flex;
            align-items: flex-start;
            gap: 2rem;
            position: relative;
        }
        .p-animated-timeline-right > .p-animated-timeline-entry {
            flex-direction: row-reverse;
        }
        .p-animated-timeline-entry-header {
            position: sticky;
            top: var(--timeline-title-top, 6rem);
            z-index: 1;
            display: flex;
            align-items: center;
            gap: 1rem;
            align-self: flex-start;
            width: 40%;
            max-width: 20rem;
        }
        .p-animated-timeline-right > .p-animated-timeline-entry .p-animated-timeline-entry-header {
            flex-direction: row-reverse;
        }
        .p-animated-timeline-circle {
            display: grid;
            place-items: center;
            flex: none;
            width: 2.5rem;
            height: 2.5rem;
            border-radius: 50%;
            background: var(--p-animatedtimeline-circle-background, var(--p-content-background, transparent));
            box-shadow: 0 0 0 1px var(--timeline-path-color);
        }
        .p-animated-timeline-circle-core {
            width: 1rem;
            height: 1rem;
            border-radius: 50%;
            background: var(--timeline-path-color);
        }
        @supports (animation-timeline: view()) {
            .p-animated-timeline-circle-core {
                animation: p-animated-timeline-dot linear both;
                animation-timeline: view();
                animation-range: entry 40% entry 70%;
            }
        }
        @keyframes p-animated-timeline-dot {
            to {
                background: var(--timeline-gradient-start);
            }
        }
        .p-animated-timeline-entry-title {
            font-weight: var(--p-animatedtimeline-title-font-weight, 600);
            font-size: var(--p-animatedtimeline-title-font-size, 1.25rem);
        }
        .p-animated-timeline-entry-content {
            flex: 1;
            min-width: 0;
        }
        @container (max-width: 40rem) {
            .p-animated-timeline-entry {
                flex-direction: column !important;
                gap: 0.75rem;
                padding-inline-start: 3.5rem;
            }
            .p-animated-timeline-right .p-animated-timeline-entry {
                padding-inline-start: 0;
                padding-inline-end: 3.5rem;
            }
            .p-animated-timeline-entry-header {
                position: static;
                width: auto;
                max-width: none;
            }
            .p-animated-timeline-circle {
                position: absolute;
                inset-inline-start: 0;
                top: 0;
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-animated-timeline-circle-core {
                animation: none;
                background: var(--timeline-gradient-start);
            }
        }
    `;
}

/**
 *
 * One entry of an AnimatedTimeline.
 *
 * [Live Demo](https://optimus.openng.org/effects/animated-timeline/)
 *
 * @module animatedtimelineentrystyle
 *
 */
export enum AnimatedTimelineEntryClasses {
    /**
     * Class name of the root element
     */
    root = 'p-animated-timeline-entry',
    /**
     * Class name of the sticky header that holds the marker and the title
     */
    header = 'p-animated-timeline-entry-header',
    /**
     * Class name of the marker circle
     */
    circle = 'p-animated-timeline-circle',
    /**
     * Class name of the inner core of the marker
     */
    circleCore = 'p-animated-timeline-circle-core',
    /**
     * Class name of the title
     */
    title = 'p-animated-timeline-entry-title',
    /**
     * Class name of the entry body
     */
    content = 'p-animated-timeline-entry-content'
}
export interface AnimatedTimelineEntryStyle extends BaseStyle {}
