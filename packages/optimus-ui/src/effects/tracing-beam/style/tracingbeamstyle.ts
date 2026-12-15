import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: 'p-tracing-beam',
    rail: 'p-tracing-beam-rail',
    dot: 'p-tracing-beam-dot',
    dotCore: 'p-tracing-beam-dot-core',
    line: 'p-tracing-beam-line',
    glow: 'p-tracing-beam-glow',
    content: 'p-tracing-beam-content'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-tracingbeam-gradient-top|middle|bottom`, `--p-tracingbeam-rail-color`,
 * `--p-tracingbeam-dot-background`, `--p-tracingbeam-dot-active-background`, `--p-tracingbeam-dot-shadow`.
 */
@Injectable()
export class TracingBeamStyle extends BaseStyle {
    name = 'tracingbeam';

    classes = classes;

    style = /*css*/ `
        @property --tracing-beam-a {
            syntax: '<percentage>';
            inherits: false;
            initial-value: 0%;
        }
        @property --tracing-beam-b {
            syntax: '<percentage>';
            inherits: false;
            initial-value: 100%;
        }
        .p-tracing-beam {
            --beam-top: var(--p-tracingbeam-gradient-top, #ae48ff);
            --beam-mid: var(--p-tracingbeam-gradient-middle, #6344f5);
            --beam-bottom: var(--p-tracingbeam-gradient-bottom, #18ccfc);
            --beam-track: var(--p-tracingbeam-rail-color, rgb(144 145 160 / 0.3));
            --beam-active: var(--p-tracingbeam-dot-active-background, var(--p-emerald-500, #10b981));
            position: relative;
            display: block;
            padding-inline-start: 2.5rem;
        }
        .p-tracing-beam-rail {
            position: absolute;
            inset-block: 0;
            inset-inline-start: 0;
            width: 1rem;
            display: flex;
            flex-direction: column;
            align-items: center;
            padding-top: 0.75rem;
        }
        .p-tracing-beam-dot {
            display: grid;
            place-items: center;
            width: 1rem;
            height: 1rem;
            flex: none;
            border: 1px solid var(--beam-track);
            border-radius: 50%;
            background: var(--p-tracingbeam-dot-background, var(--p-content-background, transparent));
            box-shadow: var(--p-tracingbeam-dot-shadow, 0 3px 8px rgb(0 0 0 / 0.24));
        }
        .p-tracing-beam-dot-core {
            width: 0.5rem;
            height: 0.5rem;
            border-radius: 50%;
            background: var(--beam-track);
        }
        .p-tracing-beam-line {
            flex: 1;
            width: 2px;
            margin-top: 0.5rem;
            border-radius: 2px;
            background: var(--beam-track);
            overflow: hidden;
        }
        .p-tracing-beam-glow {
            display: block;
            width: 100%;
            height: 100%;
            background: linear-gradient(to bottom, transparent var(--tracing-beam-a), var(--beam-bottom) var(--tracing-beam-a), var(--beam-mid), var(--beam-top) var(--tracing-beam-b), transparent var(--tracing-beam-b));
        }
        @supports (animation-timeline: view()) {
            .p-tracing-beam {
                timeline-scope: --p-tracing-beam;
                view-timeline: --p-tracing-beam block;
            }
            .p-tracing-beam-glow {
                animation:
                    p-beam-head linear both,
                    p-beam-tail linear both;
                animation-timeline: --p-tracing-beam, --p-tracing-beam;
                animation-range:
                    cover 0% cover 85%,
                    cover 15% cover 100%;
            }
            .p-tracing-beam-dot-core {
                animation: p-beam-dot linear both;
                animation-timeline: --p-tracing-beam;
                animation-range: cover 0% cover 8%;
            }
        }
        @keyframes p-beam-head {
            from {
                --tracing-beam-b: 0%;
            }
            to {
                --tracing-beam-b: 100%;
            }
        }
        @keyframes p-beam-tail {
            from {
                --tracing-beam-a: 0%;
            }
            to {
                --tracing-beam-a: 100%;
            }
        }
        @keyframes p-beam-dot {
            to {
                background: var(--beam-active);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .p-tracing-beam-glow,
            .p-tracing-beam-dot-core {
                animation: none;
            }
            .p-tracing-beam-glow {
                --tracing-beam-a: 0%;
                --tracing-beam-b: 100%;
            }
        }
    `;
}

/**
 *
 * TracingBeam is a line that lights up beside long content while it scrolls through the viewport.
 *
 * [Live Demo](https://optimus.openng.org/effects/tracing-beam/)
 *
 * @module tracingbeamstyle
 *
 */
export enum TracingBeamClasses {
    /**
     * Class name of the root element
     */
    root = 'p-tracing-beam',
    /**
     * Class name of the rail that holds the dot and the line
     */
    rail = 'p-tracing-beam-rail',
    /**
     * Class name of the dot at the top of the rail
     */
    dot = 'p-tracing-beam-dot',
    /**
     * Class name of the inner core of the dot
     */
    dotCore = 'p-tracing-beam-dot-core',
    /**
     * Class name of the unlit line
     */
    line = 'p-tracing-beam-line',
    /**
     * Class name of the lit part of the line
     */
    glow = 'p-tracing-beam-glow',
    /**
     * Class name of the element that wraps the projected content
     */
    content = 'p-tracing-beam-content'
}
export interface TracingBeamStyle extends BaseStyle {}
