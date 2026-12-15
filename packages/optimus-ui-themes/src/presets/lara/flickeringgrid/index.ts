import type { FlickeringGridDesignTokens, FlickeringGridTokenSections } from '@openng/optimus-ui-themes/types/flickeringgrid';

export const root: FlickeringGridTokenSections.Root = {
    background: 'transparent'
};

export const square: FlickeringGridTokenSections.Square = {
    color: '{surface.500}'
};

export default {
    root,
    square
} satisfies FlickeringGridDesignTokens;
