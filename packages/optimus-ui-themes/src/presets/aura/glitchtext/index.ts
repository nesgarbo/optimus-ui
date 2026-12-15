import type { GlitchTextDesignTokens, GlitchTextTokenSections } from '@openng/optimus-ui-themes/types/glitchtext';

export const layers: GlitchTextTokenSections.Layers = {
    background: '{content.background}'
};

export const shadows: GlitchTextTokenSections.Shadows = {
    first: '-4px 0 #ff0050',
    second: '4px 0 #00e5ff'
};

export default {
    layers,
    shadows
} satisfies GlitchTextDesignTokens;
