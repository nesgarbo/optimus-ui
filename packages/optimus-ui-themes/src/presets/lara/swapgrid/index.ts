import type { SwapGridDesignTokens, SwapGridTokenSections } from '@openng/optimus-ui-themes/types/swapgrid';

export const root: SwapGridTokenSections.Root = {
    gap: '1rem'
};

export const item: SwapGridTokenSections.Item = {
    borderRadius: '0.75rem',
    draggingShadow: '0 12px 32px rgb(0 0 0 / 0.25)'
};

export const ring: SwapGridTokenSections.Ring = {
    color: '{primary.color}'
};

export default {
    root,
    item,
    ring
} satisfies SwapGridDesignTokens;
