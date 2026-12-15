import { Injectable } from '@angular/core';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => ['p-theme-toggle', { 'p-theme-toggle-dark': instance.dark() }],
    button: 'p-theme-toggle-button',
    icon: 'p-theme-toggle-icon',
    sun: 'p-theme-toggle-sun',
    moon: 'p-theme-toggle-moon'
};

/**
 * Tokens (all optional, set them on the element or an ancestor):
 * `--p-themetoggle-size`, `--p-themetoggle-hover-background`, `--p-themetoggle-focus-ring-color`.
 */
@Injectable()
export class ThemeToggleStyle extends BaseStyle {
    name = 'themetoggle';

    classes = classes;

    style = /*css*/ `
        .p-theme-toggle {
            display: inline-flex;
        }
        .p-theme-toggle-button {
            display: inline-grid;
            place-items: center;
            width: var(--p-themetoggle-size, 2.25rem);
            height: var(--p-themetoggle-size, 2.25rem);
            padding: 0;
            border: 0;
            border-radius: 50%;
            background: transparent;
            color: inherit;
            cursor: pointer;
        }
        .p-theme-toggle-button:hover {
            background: var(--p-themetoggle-hover-background, color-mix(in srgb, currentColor 10%, transparent));
        }
        .p-theme-toggle-button:focus-visible {
            outline: 2px solid var(--p-themetoggle-focus-ring-color, currentColor);
            outline-offset: 2px;
        }
        .p-theme-toggle-icon {
            grid-area: 1 / 1;
            overflow: visible;
        }
        .p-theme-toggle-sun,
        .p-theme-toggle-moon {
            transform-origin: 12px 12px;
            transition:
                transform 0.4s ease,
                opacity 0.3s ease;
        }
        .p-theme-toggle-sun {
            transform: rotate(-90deg) scale(0.4);
            opacity: 0;
        }
        .p-theme-toggle-moon {
            opacity: 1;
        }
        .p-theme-toggle-dark .p-theme-toggle-sun {
            transform: none;
            opacity: 1;
        }
        .p-theme-toggle-dark .p-theme-toggle-moon {
            transform: rotate(90deg) scale(0.4);
            opacity: 0;
        }
        html.p-theme-switching::view-transition-old(root),
        html.p-theme-switching::view-transition-new(root) {
            animation: none;
            mix-blend-mode: normal;
        }
        @media (prefers-reduced-motion: reduce) {
            .p-theme-toggle-sun,
            .p-theme-toggle-moon {
                transition: none;
            }
        }
    `;
}

/**
 *
 * ThemeToggle is a light/dark switch that reveals the new theme with the View Transitions API.
 *
 * [Live Demo](https://optimus.openng.org/effects/theme-toggle/)
 *
 * @module themetogglestyle
 *
 */
export enum ThemeToggleClasses {
    /**
     * Class name of the root element
     */
    root = 'p-theme-toggle',
    /**
     * Class name of the button
     */
    button = 'p-theme-toggle-button',
    /**
     * Class name of the icon
     */
    icon = 'p-theme-toggle-icon',
    /**
     * Class name of the sun shown in dark mode
     */
    sun = 'p-theme-toggle-sun',
    /**
     * Class name of the moon shown in light mode
     */
    moon = 'p-theme-toggle-moon'
}
export interface ThemeToggleStyle extends BaseStyle {}
