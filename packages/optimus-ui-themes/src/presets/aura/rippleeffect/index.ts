import type { RippleEffectDesignTokens, RippleEffectTokenSections } from '@openng/optimus-ui-themes/types/rippleeffect';

export const root: RippleEffectTokenSections.Root = {
    background: 'transparent'
};

export const ring: RippleEffectTokenSections.Ring = {
    background: 'color-mix(in srgb, {surface.500} 50%, transparent)',
    border: 'color-mix(in srgb, {surface.500} 60%, transparent)',
    duration: '2s'
};

export default {
    root,
    ring
} satisfies RippleEffectDesignTokens;
