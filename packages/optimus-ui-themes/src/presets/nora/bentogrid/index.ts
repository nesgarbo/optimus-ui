import type { BentoGridDesignTokens, BentoGridTokenSections } from '@openng/optimus-ui-themes/types/bentogrid';

export const root: BentoGridTokenSections.Root = {
    gap: '1rem',
    rowHeight: '16rem'
};

export const item: BentoGridTokenSections.Item = {
    background: '{content.background}',
    borderColor: '{content.border.color}',
    borderRadius: '0.75rem',
    shadowColor: 'rgb(0 0 0 / 0.23)'
};

export default {
    root,
    item
} satisfies BentoGridDesignTokens;
