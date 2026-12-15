import type { ParticlesDesignTokens, ParticlesTokenSections } from '@openng/optimus-ui-themes/types/particles';

export const root: ParticlesTokenSections.Root = {
    background: 'transparent'
};

export const particle: ParticlesTokenSections.Particle = {
    color: '{surface.400}'
};

export default {
    root,
    particle
} satisfies ParticlesDesignTokens;
