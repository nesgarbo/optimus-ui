import type { GridScanDesignTokens, GridScanTokenSections } from '@openng/optimus-ui-themes/types/gridscan';

export const root: GridScanTokenSections.Root = {
    background: '{surface.950}',
    color: '{surface.0}'
};

export const grid: GridScanTokenSections.Grid = {
    color: '#392e4e'
};

export const scan: GridScanTokenSections.Scan = {
    color: '#FF9FFC'
};

export default {
    root,
    grid,
    scan
} satisfies GridScanDesignTokens;
