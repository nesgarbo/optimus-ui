import type { DotpatternDesignTokens, DotpatternTokenSections } from '@openng/optimus-ui-themes/types/dotpattern';

export const root: DotpatternTokenSections.Root = {
    background: 'transparent'
};

export const dot: DotpatternTokenSections.Dot = {
    color: 'color-mix(in srgb, {surface.400} 80%, transparent)',
    gap: '16px',
    radius: '1px'
};

export const fade: DotpatternTokenSections.Fade = {
    radius: '500px'
};

export default {
    root,
    dot,
    fade
} satisfies DotpatternDesignTokens;
