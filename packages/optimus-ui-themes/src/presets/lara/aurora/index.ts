import type { AuroraDesignTokens, AuroraTokenSections } from '@openng/optimus-ui-themes/types/aurora';

export const root: AuroraTokenSections.Root = {
    background: '{content.background}',
    color: '{content.color}'
};

export const bands: AuroraTokenSections.Bands = {
    first: '{blue.500}',
    second: '{cyan.400}',
    third: '{purple.500}'
};

export default {
    root,
    bands
} satisfies AuroraDesignTokens;
