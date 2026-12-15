import type { FaultyTerminalDesignTokens, FaultyTerminalTokenSections } from '@openng/optimus-ui-themes/types/faultyterminal';

export const root: FaultyTerminalTokenSections.Root = {
    background: '#000000',
    color: '{surface.0}'
};

export const screen: FaultyTerminalTokenSections.Screen = {
    tint: '#84bd7d'
};

export default {
    root,
    screen
} satisfies FaultyTerminalDesignTokens;
