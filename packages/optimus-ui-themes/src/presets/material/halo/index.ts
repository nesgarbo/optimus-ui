import type { HaloDesignTokens, HaloTokenSections } from '@openng/optimus-ui-themes/types/halo';

export const root: HaloTokenSections.Root = {
    background: '{content.background}',
    color: '{content.color}'
};

export const glow: HaloTokenSections.Glow = {
    first: '#5fffda',
    second: '#46a8ff',
    third: '#cc32f6'
};

export const shadow: HaloTokenSections.Shadow = {
    first: 'rgba(234, 255, 95, 0.8)',
    second: 'rgba(244, 173, 108, 0.5)',
    third: 'rgba(225, 71, 181, 0.6)'
};

export default {
    root,
    glow,
    shadow
} satisfies HaloDesignTokens;
