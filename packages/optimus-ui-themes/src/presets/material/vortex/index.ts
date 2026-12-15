import type { VortexDesignTokens, VortexTokenSections } from '@openng/optimus-ui-themes/types/vortex';

export const root: VortexTokenSections.Root = {
    background: '{surface.950}',
    color: '{surface.0}'
};

export const waves: VortexTokenSections.Waves = {
    blur: '3px',
    stroke: '8px',
    firstStart: '#8533ff',
    firstEnd: '#9600fa',
    secondStart: '#0048a6',
    secondEnd: '#8533ff'
};

export const animation: VortexTokenSections.Animation = {
    duration: '8s'
};

export default {
    root,
    waves,
    animation
} satisfies VortexDesignTokens;
