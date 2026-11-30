import type { PdfEditorDesignTokens, PdfEditorTokenSections } from '@openng/optimus-ui-themes/types/pdfeditor';

export const root: PdfEditorTokenSections.Root = {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    height: '40rem'
};

export const toolbar: PdfEditorTokenSections.Toolbar = {
    background: '{content.background}',
    gap: '0.5rem',
    padding: '0.5rem 0.75rem',
    statusColor: '{text.muted.color}',
    statusFontSize: '0.875rem'
};

export const sidebar: PdfEditorTokenSections.Sidebar = {
    width: '10rem',
    background: '{content.background}',
    padding: '0.75rem',
    gap: '0.25rem'
};

export const thumbnail: PdfEditorTokenSections.Thumbnail = {
    padding: '0.5rem',
    gap: '0.375rem',
    borderRadius: '0.5rem',
    borderColor: 'transparent',
    hoverBackground: '{content.hover.background}',
    activeBackground: '{highlight.background}',
    activeBorderColor: '{primary.color}',
    color: '{text.muted.color}',
    activeColor: '{highlight.color}',
    fontSize: '0.75rem',
    shadow: '0 1px 2px rgb(0 0 0 / 0.16), 0 2px 6px rgb(0 0 0 / 0.08)'
};

export const stage: PdfEditorTokenSections.Stage = {
    padding: '1.5rem'
};

export const page: PdfEditorTokenSections.Page = {
    background: '#ffffff',
    shadow: '0 2px 4px -1px rgb(0 0 0 / 0.2), 0 4px 5px 0 rgb(0 0 0 / 0.14), 0 1px 10px 0 rgb(0 0 0 / 0.12)',
    borderRadius: '0'
};

export const selection: PdfEditorTokenSections.Selection = {
    color: '{primary.color}',
    background: 'color-mix(in srgb, {primary.color}, transparent 94%)',
    borderWidth: '1.5px'
};

export const handle: PdfEditorTokenSections.Handle = {
    size: '0.625rem',
    background: '#ffffff',
    borderColor: '{primary.color}',
    borderWidth: '1.5px',
    borderRadius: '2px'
};

export const field: PdfEditorTokenSections.Field = {
    background: 'color-mix(in srgb, {primary.color}, transparent 90%)',
    borderColor: 'color-mix(in srgb, {primary.color}, transparent 55%)',
    focusBackground: '#ffffff',
    focusBorderColor: '{primary.color}',
    color: '#000000',
    borderRadius: '2px'
};

export const editor: PdfEditorTokenSections.Editor = {
    background: '#ffffff',
    borderColor: '{primary.color}',
    color: '{primary.color}'
};

export const placeholder: PdfEditorTokenSections.Placeholder = {
    color: '{text.muted.color}',
    gap: '0.75rem'
};

export const colorScheme: PdfEditorTokenSections.ColorScheme = {
    light: {
        stage: {
            background: '{surface.100}'
        }
    },
    dark: {
        stage: {
            background: '{surface.950}'
        }
    }
};

export default {
    root,
    toolbar,
    sidebar,
    thumbnail,
    stage,
    page,
    selection,
    handle,
    field,
    editor,
    placeholder,
    colorScheme
} satisfies PdfEditorDesignTokens;
