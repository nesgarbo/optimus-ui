import { GridTimelineSerpentineAndNeuralLayoutsUsageDoc } from '@/doc/diagram/grid-timeline-serpentine-and-neural-layouts/usage-doc';
import { GridTimelineSerpentineAndNeuralLayoutsGridDoc } from '@/doc/diagram/grid-timeline-serpentine-and-neural-layouts/grid-doc';
import { GridTimelineSerpentineAndNeuralLayoutsTimelineDoc } from '@/doc/diagram/grid-timeline-serpentine-and-neural-layouts/timeline-doc';
import { GridTimelineSerpentineAndNeuralLayoutsSerpentineDoc } from '@/doc/diagram/grid-timeline-serpentine-and-neural-layouts/serpentine-doc';
import { GridTimelineSerpentineAndNeuralLayoutsNeuralDoc } from '@/doc/diagram/grid-timeline-serpentine-and-neural-layouts/neural-doc';
import { GridTimelineSerpentineAndNeuralLayoutsContractDoc } from '@/doc/diagram/grid-timeline-serpentine-and-neural-layouts/contract-doc';

/**
 * Page "Grid, Timeline, Serpentine and Neural Layouts" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/grid-timeline-serpentine-and-neural-layouts/`.
 */
export const GRID_TIMELINE_SERPENTINE_AND_NEURAL_LAYOUTS_PAGE = {
    id: 'grid-timeline-serpentine-and-neural-layouts',
    label: 'Grid, Timeline, Serpentine and Neural Layouts',
    group: 'layouts',
    description: 'Arrange complete explicit slot, numeric time, traversal and layer memberships.',
    children: [
        { id: 'grid-timeline-serpentine-and-neural-layouts-usage', label: 'Usage', component: GridTimelineSerpentineAndNeuralLayoutsUsageDoc },
        { id: 'grid-timeline-serpentine-and-neural-layouts-grid', label: 'Grid slots', component: GridTimelineSerpentineAndNeuralLayoutsGridDoc },
        { id: 'grid-timeline-serpentine-and-neural-layouts-timeline', label: 'Numeric timeline', component: GridTimelineSerpentineAndNeuralLayoutsTimelineDoc },
        { id: 'grid-timeline-serpentine-and-neural-layouts-serpentine', label: 'Alternating serpentine traversal', component: GridTimelineSerpentineAndNeuralLayoutsSerpentineDoc },
        { id: 'grid-timeline-serpentine-and-neural-layouts-neural', label: 'Explicit neural layers', component: GridTimelineSerpentineAndNeuralLayoutsNeuralDoc },
        { id: 'grid-timeline-serpentine-and-neural-layouts-contract', label: 'Shared placement contract', component: GridTimelineSerpentineAndNeuralLayoutsContractDoc }
    ] as { id: string; label: string; component: unknown }[]
};
