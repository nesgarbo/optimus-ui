import type { SpotlightDesignTokens, SpotlightTokenSections } from '@openng/optimus-ui-themes/types/spotlight';

export const root: SpotlightTokenSections.Root = {
    background: 'transparent'
};

export const light: SpotlightTokenSections.Light = {
    color: '{content.color}',
    opacity: '0.21',
    duration: '2s'
};

export default {
    root,
    light
} satisfies SpotlightDesignTokens;
