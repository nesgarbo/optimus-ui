import type { DataGridDesignTokens, DataGridTokenSections } from '@openng/optimus-ui-themes/types/datagrid';

// The values of the original theme file (themes/primeone.css), written with the semantic tokens of the preset. Light and dark values share one token with
// light-dark(), so there is no colorScheme section. A token missing here has a fallback in the stylesheet (see the descriptions of the types).

export const root: DataGridTokenSections.Root = {
    surface: '{content.background}',
    borderColor: '{content.border.color}',
    inputBorderColor: 'light-dark({surface.500}, {surface.400})',
    borderRadius: '{content.border.radius}',
    textColor: '{text.color}',
    mutedTextColor: 'light-dark(color-mix(in oklab, {text.muted.color} 80%, {text.color}), {text.muted.color})'
};

export const header: DataGridTokenSections.Header = {
    background: 'light-dark({surface.50}, {surface.800})'
};

export const row: DataGridTokenSections.Row = {
    hoverBackground: 'light-dark({content.hover.background}, color-mix(in srgb, {surface.700} 60%, {surface.800}))',
    stripedBackground: 'light-dark({surface.50}, color-mix(in srgb, {surface.800} 50%, {surface.900}))',
    selectedBackground: '{highlight.background}',
    selectedTextColor: '{highlight.color}'
};

export const group: DataGridTokenSections.Group = {
    background: 'light-dark({surface.50}, color-mix(in srgb, {surface.700} 30%, {surface.800}))'
};

export const detail: DataGridTokenSections.Detail = {
    background: 'light-dark({surface.50}, {surface.900})'
};

export const frozen: DataGridTokenSections.Frozen = {
    seamColor: 'light-dark({surface.300}, {surface.600})'
};

export const resize: DataGridTokenSections.Resize = {
    indicatorWidth: '2px'
};

export const cell: DataGridTokenSections.Cell = {
    padding: '0 .75rem',
    smPadding: '0 .5rem',
    lgPadding: '0 1rem'
};

export const focus: DataGridTokenSections.Focus = {
    ringColor: 'light-dark(color-mix(in oklab, {focus.ring.color} 65%, black), {focus.ring.color})',
    ringWidth: '2px',
    ringOffset: '-2px'
};

export const selection: DataGridTokenSections.Selection = {
    hoverBorderColor: 'light-dark({surface.600}, {surface.300})'
};

export const accent: DataGridTokenSections.Accent = {
    color: 'light-dark(color-mix(in oklab, {primary.color} 70%, black), {primary.color})',
    contrastColor: '{primary.contrast.color}'
};

export const invalid: DataGridTokenSections.Invalid = {
    color: 'light-dark(#dc2626, #f87171)',
    textColor: 'light-dark(#b91c1c, #fca5a5)'
};

export const skeleton: DataGridTokenSections.Skeleton = {
    background: 'light-dark({surface.200}, {surface.700})'
};

export const flash: DataGridTokenSections.Flash = {
    color: 'light-dark(#f59e0b, #d97706)',
    upColor: 'light-dark(#16a34a, #15803d)',
    downColor: 'light-dark(#dc2626, #b91c1c)',
    duration: '.7s'
};

export const modified: DataGridTokenSections.Modified = {
    color: 'light-dark(#c2410c, #fb923c)',
    size: '.5rem'
};

export const search: DataGridTokenSections.Search = {
    background: 'light-dark(#fde68a, #854d0e)',
    currentBackground: 'light-dark(#fb923c, #c2410c)'
};

export const overlay: DataGridTokenSections.Overlay = {
    zIndex: '1000',
    shadow: '0 8px 24px rgb(0 0 0 / .12)'
};

export const drag: DataGridTokenSections.Drag = {
    shadow: '0 10px 28px rgb(0 0 0 / .18), 0 2px 6px rgb(0 0 0 / .12)'
};

export const floating: DataGridTokenSections.Floating = {
    shadow: '0 1px 2px rgb(0 0 0 / .12), 0 4px 12px rgb(0 0 0 / .12)'
};

export const reveal: DataGridTokenSections.Reveal = {
    shadow: '0 2px 8px rgb(0 0 0 / .12)'
};

export const contextMenu: DataGridTokenSections.ContextMenu = {
    borderRadius: '.5rem'
};

export const errorRetry: DataGridTokenSections.ErrorRetry = {
    borderRadius: '.375rem'
};

export const motion: DataGridTokenSections.Motion = {
    duration: '.35s',
    fadeDuration: '.2s'
};

export default {
    root,
    header,
    row,
    group,
    detail,
    frozen,
    resize,
    cell,
    focus,
    selection,
    accent,
    invalid,
    skeleton,
    flash,
    modified,
    search,
    overlay,
    drag,
    floating,
    reveal,
    contextMenu,
    errorRetry,
    motion
} satisfies DataGridDesignTokens;
