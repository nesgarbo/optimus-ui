import type { LampDesignTokens, LampTokenSections } from '@openng/optimus-ui-themes/types/lamp';

export const root: LampTokenSections.Root = {
    background: '{content.background}',
    color: '{content.color}'
};

export const light: LampTokenSections.Light = {
    color: '{cyan.400}'
};

export default {
    root,
    light
} satisfies LampDesignTokens;
