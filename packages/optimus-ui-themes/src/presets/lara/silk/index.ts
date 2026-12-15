import type { SilkDesignTokens, SilkTokenSections } from '@openng/optimus-ui-themes/types/silk';

export const root: SilkTokenSections.Root = {
    background: '{surface.950}',
    color: '{surface.0}'
};

export const fabric: SilkTokenSections.Fabric = {
    color: '#7B7481'
};

export default {
    root,
    fabric
} satisfies SilkDesignTokens;
