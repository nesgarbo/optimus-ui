import type { BackgroundBeamsDesignTokens, BackgroundBeamsTokenSections } from '@openng/optimus-ui-themes/types/backgroundbeams';

export const root: BackgroundBeamsTokenSections.Root = {
    background: 'transparent'
};

export const beam: BackgroundBeamsTokenSections.Beam = {
    color: 'color-mix(in srgb, {content.color} 15%, transparent)'
};

export const pulse: BackgroundBeamsTokenSections.Pulse = {
    first: '#18ccfc',
    second: '#6344f5',
    third: '#ae48ff'
};

export default {
    root,
    beam,
    pulse
} satisfies BackgroundBeamsDesignTokens;
