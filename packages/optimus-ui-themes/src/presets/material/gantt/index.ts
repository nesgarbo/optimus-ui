import type { GanttDesignTokens, GanttTokenSections } from '@openng/optimus-ui-themes/types/gantt';

// The values of the original theme file (themes/primeone.css), written with the semantic tokens of the preset. Light and dark values share one token with light-dark(),
// so there is no colorScheme section. A token missing here has a fallback in the stylesheet (see the descriptions of the types).

export const root: GanttTokenSections.Root = {
    background: '{content.background}',
    color: '{text.color}',
    mutedColor: '{text.muted.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}'
};

export const header: GanttTokenSections.Header = {
    background: '{content.hover.background}',
    tierHeight: '32px'
};

export const task: GanttTokenSections.Task = {
    color: '{text.color}'
};

export const summary: GanttTokenSections.Summary = {
    background: '{text.muted.color}'
};

export const milestone: GanttTokenSections.Milestone = {
    background: '{primary.color}'
};

export const selected: GanttTokenSections.Selected = {
    background: '{highlight.background}'
};

export const ghost: GanttTokenSections.Ghost = {
    background: 'light-dark(color-mix(in srgb, {primary.color} 22%, transparent), color-mix(in srgb, {primary.color} 30%, transparent))',
    borderColor: '{primary.color}',
    color: '{text.color}'
};

export const taskbar: GanttTokenSections.Taskbar = {
    sourceOpacity: '.6'
};

export default {
    root,
    header,
    task,
    summary,
    milestone,
    selected,
    ghost,
    taskbar
} satisfies GanttDesignTokens;
