import { SpiralFunnelAndFishboneLayoutsUsageDoc } from '@/doc/diagram/spiral-funnel-and-fishbone-layouts/usage-doc';
import { SpiralFunnelAndFishboneLayoutsSpiralDoc } from '@/doc/diagram/spiral-funnel-and-fishbone-layouts/spiral-doc';
import { SpiralFunnelAndFishboneLayoutsFunnelDoc } from '@/doc/diagram/spiral-funnel-and-fishbone-layouts/funnel-doc';
import { SpiralFunnelAndFishboneLayoutsFishboneDoc } from '@/doc/diagram/spiral-funnel-and-fishbone-layouts/fishbone-doc';
import { SpiralFunnelAndFishboneLayoutsLimitsDoc } from '@/doc/diagram/spiral-funnel-and-fishbone-layouts/limits-doc';

/**
 * Page "Spiral, Funnel and Fishbone Layouts" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/spiral-funnel-and-fishbone-layouts/`.
 */
export const SPIRAL_FUNNEL_AND_FISHBONE_LAYOUTS_PAGE = {
    id: 'spiral-funnel-and-fishbone-layouts',
    label: 'Spiral, Funnel and Fishbone Layouts',
    group: 'layouts',
    description: 'Use explicit ordered stages and cause junctions, keeping shape construction separate from placement.',
    children: [
        { id: 'spiral-funnel-and-fishbone-layouts-usage', label: 'Usage', component: SpiralFunnelAndFishboneLayoutsUsageDoc },
        { id: 'spiral-funnel-and-fishbone-layouts-spiral', label: 'Expanding spiral', component: SpiralFunnelAndFishboneLayoutsSpiralDoc },
        { id: 'spiral-funnel-and-fishbone-layouts-funnel', label: 'Construct funnel geometry, then place stages', component: SpiralFunnelAndFishboneLayoutsFunnelDoc },
        { id: 'spiral-funnel-and-fishbone-layouts-fishbone', label: 'Explicit fishbone graph', component: SpiralFunnelAndFishboneLayoutsFishboneDoc },
        { id: 'spiral-funnel-and-fishbone-layouts-limits', label: 'Constraints and limits', component: SpiralFunnelAndFishboneLayoutsLimitsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
