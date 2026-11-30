import { SnappingUsageDoc } from '@/doc/diagram/snapping/usage-doc';
import { SnappingChooseGridAndRulerPreferencesDoc } from '@/doc/diagram/snapping/choose-grid-and-ruler-preferences-doc';
import { SnappingSnapToGeometryAndPortsDoc } from '@/doc/diagram/snapping/snap-to-geometry-and-ports-doc';
import { SnappingOptionsAndLimitsDoc } from '@/doc/diagram/snapping/options-and-limits-doc';

/**
 * Page "Snapping" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/snapping/`.
 */
export const SNAPPING_PAGE = {
    id: 'snapping',
    label: 'Snapping',
    group: 'interaction',
    description: 'Own grid and ruler preferences, then snap pointer edits to body geometry and ports.',
    children: [
        { id: 'snapping-usage', label: 'Usage', component: SnappingUsageDoc },
        { id: 'snapping-choose-grid-and-ruler-preferences', label: 'Choose grid and ruler preferences', component: SnappingChooseGridAndRulerPreferencesDoc },
        { id: 'snapping-snap-to-geometry-and-ports', label: 'Snap to geometry and ports', component: SnappingSnapToGeometryAndPortsDoc },
        { id: 'snapping-options-and-limits', label: 'Options and limits', component: SnappingOptionsAndLimitsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
