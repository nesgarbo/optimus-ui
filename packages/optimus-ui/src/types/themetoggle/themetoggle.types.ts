import type { PassThrough, PassThroughOption } from '@openng/optimus-ui/api';

/**
 * Custom pass-through(pt) options.
 * @template I Type of instance.
 *
 * @see {@link ThemeToggle.pt}
 * @group Interface
 */
export interface ThemeTogglePassThroughOptions<I = unknown> {
    /**
     * Used to pass attributes to the root's DOM element.
     */
    root?: PassThroughOption<HTMLElement, I>;
    /**
     * Used to pass attributes to the button.
     */
    button?: PassThroughOption<HTMLButtonElement, I>;
    /**
     * Used to pass attributes to the icon.
     */
    icon?: PassThroughOption<SVGSVGElement, I>;
    /**
     * Used to pass attributes to the sun shown in dark mode.
     */
    sun?: PassThroughOption<SVGGElement, I>;
    /**
     * Used to pass attributes to the moon shown in light mode.
     */
    moon?: PassThroughOption<SVGPathElement, I>;
}

/**
 * Defines valid pass-through options in ThemeToggle.
 * @see {@link ThemeTogglePassThroughOptions}
 *
 * @template I Type of instance.
 */
export type ThemeTogglePassThrough<I = unknown> = PassThrough<I, ThemeTogglePassThroughOptions<I>>;

/**
 * Reveal style of the theme switch.
 * @group Interface
 */
export type ThemeToggleAnimation = 'circle' | 'diagonal' | 'wipe' | 'fade';
