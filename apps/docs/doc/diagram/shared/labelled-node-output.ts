import type { DiagramExportOptions } from '@openng/optimus-ui/types/diagram';

/** Detached output cannot read the empty node templates of the demos, so each rectangle gets an explicit portable body. Native captions export separately. */
export const LABELLED_NODE_OUTPUT = {
    customTypes: ['rectangle'],
    adapters: {
        rectangle: ({ geometry, theme }) => [{ kind: 'rect', bounds: { ...geometry.localBounds }, radius: 8, fill: theme.nodeFill, stroke: theme.nodeStroke }]
    }
} satisfies Pick<DiagramExportOptions, 'customTypes' | 'adapters'>;
