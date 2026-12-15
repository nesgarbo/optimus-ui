import type { LightfallDesignTokens, LightfallTokenSections } from '@openng/optimus-ui-themes/types/lightfall';

export const root: LightfallTokenSections.Root = {
    background: '{surface.950}',
    color: '{surface.0}'
};

export const beam: LightfallTokenSections.Beam = {
    color: '#c379ff'
};

export default {
    root,
    beam
} satisfies LightfallDesignTokens;
