import type { DottedMapDesignTokens, DottedMapTokenSections } from '@openng/optimus-ui-themes/types/dottedmap';

export const root: DottedMapTokenSections.Root = {
    lineColor: '{sky.500}',
    mapColor: 'color-mix(in srgb, {text.color} 40%, transparent)',
    background: 'transparent'
};

export default {
    root
} satisfies DottedMapDesignTokens;
