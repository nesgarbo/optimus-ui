import type { RetroGridDesignTokens, RetroGridTokenSections } from '@openng/optimus-ui-themes/types/retrogrid';

export const root: RetroGridTokenSections.Root = {
    background: 'transparent'
};

export const grid: RetroGridTokenSections.Grid = {
    color: 'color-mix(in srgb, {content.color} 35%, transparent)',
    size: '60px',
    angle: '35deg',
    duration: '15s'
};

export const fade: RetroGridTokenSections.Fade = {
    color: '{content.background}'
};

export default {
    root,
    grid,
    fade
} satisfies RetroGridDesignTokens;
