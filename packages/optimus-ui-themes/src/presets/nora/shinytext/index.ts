import type { ShinyTextDesignTokens, ShinyTextTokenSections } from '@openng/optimus-ui-themes/types/shinytext';

export const root: ShinyTextTokenSections.Root = {
    color: '{text.muted.color}'
};

export const shimmer: ShinyTextTokenSections.Shimmer = {
    color: '{surface.0}'
};

export default {
    root,
    shimmer
} satisfies ShinyTextDesignTokens;
