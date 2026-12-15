import type { ScrollbarDesignTokens, ScrollbarTokenSections } from '@openng/optimus-ui-themes/types/scrollbar';

export const thumb: ScrollbarTokenSections.Thumb = {
    background: 'color-mix(in srgb, currentColor 40%, transparent)',
    hoverBackground: 'color-mix(in srgb, currentColor 60%, transparent)',
    borderRadius: '999px'
};

export const track: ScrollbarTokenSections.Track = {
    width: '0.5rem'
};

export default {
    thumb,
    track
} satisfies ScrollbarDesignTokens;
