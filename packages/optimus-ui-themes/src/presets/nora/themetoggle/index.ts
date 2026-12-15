import type { ThemeToggleDesignTokens, ThemeToggleTokenSections } from '@openng/optimus-ui-themes/types/themetoggle';

export const root: ThemeToggleTokenSections.Root = {
    size: '2.25rem',
    hoverBackground: 'color-mix(in srgb, currentColor 10%, transparent)'
};

export const focusRing: ThemeToggleTokenSections.FocusRing = {
    color: 'currentColor'
};

export default {
    root,
    focusRing
} satisfies ThemeToggleDesignTokens;
