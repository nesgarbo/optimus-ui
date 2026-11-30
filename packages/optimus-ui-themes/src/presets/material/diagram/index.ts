import type { DiagramDesignTokens, DiagramTokenSections } from '@openng/optimus-ui-themes/types/diagram';

export const root: DiagramTokenSections.Root = {
    background: '{content.background}',
    color: '{text.color}',
    borderColor: '{content.border.color}',
    borderRadius: '{content.border.radius}',
    height: '40rem',
    disabledOpacity: '0.6',
    fontFamily: 'inherit'
};

export const invalid: DiagramTokenSections.Invalid = {
    borderColor: '{form.field.invalid.border.color}'
};

export const canvas: DiagramTokenSections.Canvas = {
    background: '{surface.50}',
    gridColor: '{surface.400}',
    gridOpacity: '0.3'
};

export const node: DiagramTokenSections.Node = {
    background: '{content.background}',
    borderColor: '{surface.400}',
    borderWidth: '1px',
    borderRadius: '14px',
    color: '{text.color}',
    contentPadding: '1rem'
};

export const connector: DiagramTokenSections.Connector = {
    color: '{surface.500}',
    width: '2px',
    hoverColor: '{primary.color}',
    adornmentBackground: '{content.background}'
};

export const selection: DiagramTokenSections.Selection = {
    color: '{primary.color}',
    background: 'color-mix(in srgb, {primary.color}, transparent 88%)',
    focusColor: '{focus.ring.color}'
};

export const handle: DiagramTokenSections.Handle = {
    background: '{content.background}',
    borderColor: '{primary.color}',
    size: '10px'
};

export const guide: DiagramTokenSections.Guide = {
    color: '{primary.color}'
};

export const error: DiagramTokenSections.Error = {
    color: '{red.600}'
};

export const overlay: DiagramTokenSections.Overlay = {
    background: '{overlay.popover.background}',
    borderColor: '{overlay.popover.border.color}',
    borderRadius: '{overlay.popover.border.radius}',
    shadow: '{overlay.popover.shadow}',
    padding: '0.5rem'
};

export const toolbar: DiagramTokenSections.Toolbar = {
    background: '{content.background}',
    gap: '0.5rem',
    padding: '0.5rem'
};

export const panel: DiagramTokenSections.Panel = {
    background: '{content.background}',
    borderColor: '{content.border.color}',
    width: '15.75rem',
    inspectorWidth: '16.5rem',
    padding: '1rem',
    gap: '1rem'
};

export const colorScheme: DiagramTokenSections.ColorScheme = {
    light: {
        canvas: {
            background: '{surface.50}',
            gridColor: '{surface.400}'
        },
        node: {
            borderColor: '{surface.400}'
        },
        connector: {
            color: '{surface.500}'
        },
        error: {
            color: '{red.600}'
        }
    },
    dark: {
        canvas: {
            background: '{surface.950}',
            gridColor: '{surface.600}'
        },
        node: {
            borderColor: '{surface.500}'
        },
        connector: {
            color: '{surface.400}'
        },
        error: {
            color: '{red.400}'
        }
    }
};

export default {
    root,
    invalid,
    canvas,
    node,
    connector,
    selection,
    handle,
    guide,
    error,
    overlay,
    toolbar,
    panel,
    colorScheme
} satisfies DiagramDesignTokens;
