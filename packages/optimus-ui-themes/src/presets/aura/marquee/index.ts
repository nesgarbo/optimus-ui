import type { MarqueeDesignTokens, MarqueeTokenSections } from '@openng/optimus-ui-themes/types/marquee';

export const root: MarqueeTokenSections.Root = {
    gap: '1rem'
};

export const fade: MarqueeTokenSections.Fade = {
    size: '10%'
};

export default {
    root,
    fade
} satisfies MarqueeDesignTokens;
