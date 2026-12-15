import type { LightRaysDesignTokens, LightRaysTokenSections } from '@openng/optimus-ui-themes/types/lightrays';

export const root: LightRaysTokenSections.Root = {
    background: '{surface.950}',
    color: '{surface.0}'
};

export const rays: LightRaysTokenSections.Rays = {
    color: '{surface.0}'
};

export default {
    root,
    rays
} satisfies LightRaysDesignTokens;
