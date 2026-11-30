import type { SpreadsheetDesignTokens, SpreadsheetTokenSections } from '@openng/optimus-ui-themes/types/spreadsheet';

export const root: SpreadsheetTokenSections.Root = {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    height: '32rem',
    disabledOpacity: '0.6'
};

export const invalid: SpreadsheetTokenSections.Invalid = {
    borderColor: '{form.field.invalid.border.color}'
};

export const toolbar: SpreadsheetTokenSections.Toolbar = {
    background: '{content.background}',
    gap: '0.5rem',
    padding: '0.5rem'
};

export const header: SpreadsheetTokenSections.Header = {
    background: '{content.hover.background}',
    color: '{text.muted.color}',
    borderColor: '{content.border.color}',
    activeBackground: 'color-mix(in srgb, {primary.color}, transparent 85%)',
    activeColor: '{text.color}'
};

export const cell: SpreadsheetTokenSections.Cell = {
    color: '{text.color}',
    borderColor: '{content.border.color}',
    padding: '0 0.5rem',
    fontSize: '0.875rem'
};

export const selection: SpreadsheetTokenSections.Selection = {
    color: '{primary.color}',
    background: 'color-mix(in srgb, {primary.color}, transparent 90%)'
};

export const panel: SpreadsheetTokenSections.Panel = {
    background: '{overlay.popover.background}',
    borderColor: '{overlay.popover.border.color}',
    borderRadius: '{overlay.popover.border.radius}',
    shadow: '{overlay.popover.shadow}',
    padding: '0.75rem',
    gap: '0.5rem'
};

export default {
    root,
    invalid,
    toolbar,
    header,
    cell,
    selection,
    panel
} satisfies SpreadsheetDesignTokens;
