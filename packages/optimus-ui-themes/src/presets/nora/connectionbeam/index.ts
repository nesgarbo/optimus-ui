import type { ConnectionBeamDesignTokens, ConnectionBeamTokenSections } from '@openng/optimus-ui-themes/types/connectionbeam';

export const root: ConnectionBeamTokenSections.Root = {
    pathColor: '{surface.500}',
    pathOpacity: '0.2'
};

export const gradient: ConnectionBeamTokenSections.Gradient = {
    start: '{orange.400}',
    stop: '{violet.500}'
};

export default {
    root,
    gradient
} satisfies ConnectionBeamDesignTokens;
