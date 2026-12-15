import type { ShineBorderDesignTokens, ShineBorderTokenSections } from '@openng/optimus-ui-themes/types/shineborder';

export const root: ShineBorderTokenSections.Root = {
    borderRadius: '{border.radius.lg}',
    borderColor: 'transparent',
    borderWidth: '1px',
    duration: '6s'
};

export const gradient: ShineBorderTokenSections.Gradient = {
    from: '{orange.400}',
    middle: '{pink.400}',
    to: '{violet.500}'
};

export default {
    root,
    gradient
} satisfies ShineBorderDesignTokens;
