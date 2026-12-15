import type { SteelBeamsDesignTokens, SteelBeamsTokenSections } from '@openng/optimus-ui-themes/types/steelbeams';

export const root: SteelBeamsTokenSections.Root = {
    background: '{surface.950}',
    color: '{surface.0}'
};

export const light: SteelBeamsTokenSections.Light = {
    color: '{surface.0}'
};

export default {
    root,
    light
} satisfies SteelBeamsDesignTokens;
