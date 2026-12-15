import type { GlobeDesignTokens, GlobeTokenSections } from '@openng/optimus-ui-themes/types/globe';

export const root: GlobeTokenSections.Root = {
    baseColor: '{content.background}',
    dotColor: '{text.color}',
    markerColor: '{orange.500}',
    glowColor: '{content.background}'
};

export default {
    root
} satisfies GlobeDesignTokens;
