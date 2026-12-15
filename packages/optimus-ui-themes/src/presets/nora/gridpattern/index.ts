import type { GridpatternDesignTokens, GridpatternTokenSections } from '@openng/optimus-ui-themes/types/gridpattern';

export const root: GridpatternTokenSections.Root = {
    background: 'transparent'
};

export const grid: GridpatternTokenSections.Grid = {
    color: 'color-mix(in srgb, {surface.500} 25%, transparent)',
    size: '32px'
};

export const fade: GridpatternTokenSections.Fade = {
    color: 'transparent'
};

export default {
    root,
    grid,
    fade
} satisfies GridpatternDesignTokens;
