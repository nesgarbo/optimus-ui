import type { BorderBeamDesignTokens, BorderBeamTokenSections } from '@openng/optimus-ui-themes/types/borderbeam';

export const root: BorderBeamTokenSections.Root = {
    borderRadius: '{border.radius.lg}',
    borderColor: 'transparent',
    duration: '12s',
    size: '250px'
};

export const gradient: BorderBeamTokenSections.Gradient = {
    from: '{orange.400}',
    to: '{violet.500}'
};

export default {
    root,
    gradient
} satisfies BorderBeamDesignTokens;
