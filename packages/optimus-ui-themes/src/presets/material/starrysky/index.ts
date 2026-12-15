import type { StarrySkyDesignTokens, StarrySkyTokenSections } from '@openng/optimus-ui-themes/types/starrysky';

export const root: StarrySkyTokenSections.Root = {
    color: '#ffffff'
};

export const sky: StarrySkyTokenSections.Sky = {
    top: '#090a0f',
    bottom: '#1b2735'
};

export const star: StarrySkyTokenSections.Star = {
    color: '#ffffff'
};

export const shootingstar: StarrySkyTokenSections.Shootingstar = {
    head: '#cd8ef8',
    trail: '#80dffa'
};

export default {
    root,
    sky,
    star,
    shootingstar
} satisfies StarrySkyDesignTokens;
