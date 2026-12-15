import type { FloodlightDesignTokens, FloodlightTokenSections } from '@openng/optimus-ui-themes/types/floodlight';

export const root: FloodlightTokenSections.Root = {
    background: '{surface.950}',
    color: '{surface.0}'
};

export const beams: FloodlightTokenSections.Beams = {
    first: 'radial-gradient(68.54% 68.72% at 55.02% 31.46%, hsla(210, 100%, 85%, 0.15) 0, hsla(210, 100%, 55%, 0.05) 50%, hsla(210, 100%, 45%, 0) 80%)',
    second: 'radial-gradient(50% 50% at 50% 50%, hsla(210, 100%, 85%, 0.1) 0, hsla(210, 100%, 55%, 0.02) 80%, transparent 100%)',
    third: 'radial-gradient(50% 50% at 50% 50%, hsla(210, 100%, 85%, 0.1) 0, hsla(210, 100%, 45%, 0.02) 80%, transparent 100%)',
    width: 'clamp(50px, 50%, 350px)',
    rotation: '45deg'
};

export const animation: FloodlightTokenSections.Animation = {
    duration: '2s'
};

export default {
    root,
    beams,
    animation
} satisfies FloodlightDesignTokens;
