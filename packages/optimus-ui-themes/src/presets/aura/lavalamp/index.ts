import type { LavaLampDesignTokens, LavaLampTokenSections } from '@openng/optimus-ui-themes/types/lavalamp';

export const root: LavaLampTokenSections.Root = {
    background: '{surface.950}'
};

export const balls: LavaLampTokenSections.Balls = {
    color: '{surface.0}'
};

export const cursor: LavaLampTokenSections.Cursor = {
    color: '{surface.0}'
};

export default {
    root,
    balls,
    cursor
} satisfies LavaLampDesignTokens;
