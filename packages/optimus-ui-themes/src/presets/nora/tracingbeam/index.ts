import type { TracingBeamDesignTokens, TracingBeamTokenSections } from '@openng/optimus-ui-themes/types/tracingbeam';

export const gradient: TracingBeamTokenSections.Gradient = {
    top: '#ae48ff',
    middle: '#6344f5',
    bottom: '#18ccfc'
};

export const rail: TracingBeamTokenSections.Rail = {
    color: 'rgb(144 145 160 / 0.3)'
};

export const dot: TracingBeamTokenSections.Dot = {
    background: '{content.background}',
    activeBackground: '{emerald.500}',
    shadow: '0 3px 8px rgb(0 0 0 / 0.24)'
};

export default {
    gradient,
    rail,
    dot
} satisfies TracingBeamDesignTokens;
