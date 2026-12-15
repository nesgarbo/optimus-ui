import type { AnimatedTimelineDesignTokens, AnimatedTimelineTokenSections } from '@openng/optimus-ui-themes/types/animatedtimeline';

export const root: AnimatedTimelineTokenSections.Root = {
    gap: '4rem',
    stickyTop: '6rem'
};

export const gradient: AnimatedTimelineTokenSections.Gradient = {
    start: '{blue.500}',
    end: '#7f00ff'
};

export const path: AnimatedTimelineTokenSections.Path = {
    color: 'rgb(148 163 184 / 0.35)'
};

export const circle: AnimatedTimelineTokenSections.Circle = {
    background: '{content.background}'
};

export const title: AnimatedTimelineTokenSections.Title = {
    fontSize: '1.25rem',
    fontWeight: '600'
};

export default {
    root,
    gradient,
    path,
    circle,
    title
} satisfies AnimatedTimelineDesignTokens;
