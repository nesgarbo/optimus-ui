/**
 *
 * Gantt Design Tokens
 *
 * Tokens of the Gantt. The names follow the original: gantt.header.tier.height is --p-gantt-header-tier-height. A token the theme leaves unset has a fallback inside the stylesheet.
 * `--p-gantt-grid-width`, `--p-gantt-rows-height` and `--p-gantt-indent` are written inline by the workspace and the cells; they are not tokens.
 *
 * @module gantt
 *
 */

import type { ColorScheme as CS, DesignTokens, ExtendedCSS, ExtendedTokens } from '..';

/**
 * Design Token Sections
 */
export declare namespace GanttTokenSections {
    interface Root {
        /**
         * Background of the chart, its tooltips, the locked columns and the link handles.
         *
         * @designToken gantt.background
         */
        background?: string;
        /**
         * Text color of the chart, its tooltips and the link handles.
         *
         * @designToken gantt.color
         */
        color?: string;
        /**
         * Muted text: unscheduled rows, group captions, resource details. Also the dependency arrowhead and, without a dependency color, the link stroke; the default non-working shade is made from it.
         *
         * @designToken gantt.muted.color
         */
        mutedColor?: string;
        /**
         * Border of the chart, the dividers between rows, columns and header tiers, the splitter and the tooltips.
         *
         * @designToken gantt.border.color
         */
        borderColor?: string;
        /**
         * Border radius of the chart and of the resource and workload tables.
         *
         * @designToken gantt.border.radius
         */
        borderRadius?: string;
    }
    interface Header {
        /**
         * Background of the Grid and Timeline headers, the resource headings and the workload table head.
         *
         * @designToken gantt.header.background
         */
        background?: string;
        /**
         * Height of one header tier. A complete header has two tiers, so the default 32px gives 64px for both panes.
         *
         * @designToken gantt.header.tier.height
         */
        tierHeight?: string;
    }
    interface Nonworking {
        /**
         * Fill of non-working time in the Timeline header and body. Without it the shade is the muted color at 8% opacity.
         *
         * @designToken gantt.nonworking.background
         */
        background?: string;
    }
    interface Today {
        /**
         * The today line and its header marker. Without it the marker uses primary 700 in light mode and the primary color in dark mode.
         *
         * @designToken gantt.today.color
         */
        color?: string;
    }
    interface Task {
        /**
         * Fill of an ordinary task bar, its segments and the resource marker. Without it the bar is the primary color mixed into the content background.
         *
         * @designToken gantt.task.background
         */
        background?: string;
        /**
         * Label color on an ordinary task bar.
         *
         * @designToken gantt.task.color
         */
        color?: string;
        /**
         * Corner radius of ordinary bars, segments and the drag ghost (4px); the painted summary bracket uses 0 and the milestone diamond 2px. Accepts any border-radius value.
         *
         * @designToken gantt.task.radius
         */
        radius?: string;
    }
    interface Summary {
        /**
         * Fill of the summary bracket.
         *
         * @designToken gantt.summary.background
         */
        background?: string;
    }
    interface Milestone {
        /**
         * Fill of the milestone diamond.
         *
         * @designToken gantt.milestone.background
         */
        background?: string;
    }
    interface Progress {
        /**
         * Fill of the completed part of a bar. Without it the bar color is darkened by 25%.
         *
         * @designToken gantt.progress.background
         */
        background?: string;
    }
    interface Baseline {
        /**
         * Baseline marks. Without it the muted text color.
         *
         * @designToken gantt.baseline.color
         */
        color?: string;
    }
    interface Dependency {
        /**
         * Resting dependency stroke and its shared arrowhead. Without it the muted color.
         *
         * @designToken gantt.dependency.color
         */
        color?: string;
    }
    interface Selected {
        /**
         * Background of selected rows and of the pressed task in the resource panel.
         *
         * @designToken gantt.selected.background
         */
        background?: string;
    }
    interface Focus {
        /**
         * Focus rings, the resizer line, the snap guide, hover and related dependency links and the link previews.
         *
         * @designToken gantt.focus.color
         */
        color?: string;
    }
    interface Ghost {
        /**
         * Fill of the drag ghost shape.
         *
         * @designToken gantt.ghost.background
         */
        background?: string;
        /**
         * Border of the drag ghost shape.
         *
         * @designToken gantt.ghost.border.color
         */
        borderColor?: string;
        /**
         * Text color of the drag ghost and its tooltip.
         *
         * @designToken gantt.ghost.color
         */
        color?: string;
    }
    interface Taskbar {
        /**
         * Opacity of the bar that is being dragged or resized.
         *
         * @designToken gantt.taskbar.source.opacity
         */
        sourceOpacity?: string;
    }

    type ColorScheme = CS<GanttDesignTokens>;
    type CSS = ExtendedCSS;
    type Extend = ExtendedTokens;
}

export interface GanttDesignTokens extends DesignTokens<GanttDesignTokens> {
    /**
     * Used to pass tokens of the root section
     */
    root?: GanttTokenSections.Root;
    /**
     * Used to pass tokens of the header section
     */
    header?: GanttTokenSections.Header;
    /**
     * Used to pass tokens of the nonworking section
     */
    nonworking?: GanttTokenSections.Nonworking;
    /**
     * Used to pass tokens of the today section
     */
    today?: GanttTokenSections.Today;
    /**
     * Used to pass tokens of the task section
     */
    task?: GanttTokenSections.Task;
    /**
     * Used to pass tokens of the summary section
     */
    summary?: GanttTokenSections.Summary;
    /**
     * Used to pass tokens of the milestone section
     */
    milestone?: GanttTokenSections.Milestone;
    /**
     * Used to pass tokens of the progress section
     */
    progress?: GanttTokenSections.Progress;
    /**
     * Used to pass tokens of the baseline section
     */
    baseline?: GanttTokenSections.Baseline;
    /**
     * Used to pass tokens of the dependency section
     */
    dependency?: GanttTokenSections.Dependency;
    /**
     * Used to pass tokens of the selected section
     */
    selected?: GanttTokenSections.Selected;
    /**
     * Used to pass tokens of the focus section
     */
    focus?: GanttTokenSections.Focus;
    /**
     * Used to pass tokens of the ghost section
     */
    ghost?: GanttTokenSections.Ghost;
    /**
     * Used to pass tokens of the taskbar section
     */
    taskbar?: GanttTokenSections.Taskbar;
}
