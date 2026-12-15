import type { MeteorsDesignTokens, MeteorsTokenSections } from '@openng/optimus-ui-themes/types/meteors';

export const root: MeteorsTokenSections.Root = {
    background: 'transparent'
};

export const meteor: MeteorsTokenSections.Meteor = {
    color: '{slate.500}'
};

export default {
    root,
    meteor
} satisfies MeteorsDesignTokens;
