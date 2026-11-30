import { ForceLayoutUsageDoc } from '@/doc/diagram/force-layout/usage-doc';
import { ForceLayoutCyclicNetworkDoc } from '@/doc/diagram/force-layout/cyclic-network-doc';
import { ForceLayoutOptionsDoc } from '@/doc/diagram/force-layout/options-doc';
import { ForceLayoutBoundsDoc } from '@/doc/diagram/force-layout/bounds-doc';

/**
 * Page "Force Layout" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/force-layout/`.
 */
export const FORCE_LAYOUT_PAGE = {
    id: 'force-layout',
    label: 'Force Layout',
    group: 'layouts',
    description: 'Arrange cyclic networks and disconnected components with deterministic seeds and exact pins.',
    children: [
        { id: 'force-layout-usage', label: 'Usage', component: ForceLayoutUsageDoc },
        { id: 'force-layout-cyclic-network', label: 'Arrange a cyclic network and disconnected component', component: ForceLayoutCyclicNetworkDoc },
        { id: 'force-layout-options', label: 'Set force options', component: ForceLayoutOptionsDoc },
        { id: 'force-layout-bounds', label: 'Bound expensive work', component: ForceLayoutBoundsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
