import type { ThreeGlobeDesignTokens, ThreeGlobeTokenSections } from '@openng/optimus-ui-themes/types/threeglobe';

export const root: ThreeGlobeTokenSections.Root = {
    globeColor: '{blue.950}',
    landColor: 'color-mix(in srgb, {surface.0} 70%, transparent)',
    atmosphereColor: '{surface.0}',
    lightColor: '{sky.400}'
};

export const arcs: ThreeGlobeTokenSections.Arcs = {
    first: '{cyan.500}',
    second: '{blue.500}',
    third: '{indigo.500}'
};

export default {
    root,
    arcs
} satisfies ThreeGlobeDesignTokens;
