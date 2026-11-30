import { QualitativeVennLayoutUsageDoc } from '@/doc/diagram/qualitative-venn-layout/usage-doc';
import { QualitativeVennLayoutTwoSetsDoc } from '@/doc/diagram/qualitative-venn-layout/two-sets-doc';
import { QualitativeVennLayoutThreeSetsDoc } from '@/doc/diagram/qualitative-venn-layout/three-sets-doc';
import { QualitativeVennLayoutGeometryDoc } from '@/doc/diagram/qualitative-venn-layout/geometry-doc';
import { QualitativeVennLayoutTrustedOverlapDoc } from '@/doc/diagram/qualitative-venn-layout/trusted-overlap-doc';

/**
 * Page "Qualitative Venn Layout" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/qualitative-venn-layout/`.
 */
export const QUALITATIVE_VENN_LAYOUT_PAGE = {
    id: 'qualitative-venn-layout',
    label: 'Qualitative Venn Layout',
    group: 'layouts',
    description: 'Place two or three equal circles and explicit labels inside exact qualitative regions.',
    children: [
        { id: 'qualitative-venn-layout-usage', label: 'Usage', component: QualitativeVennLayoutUsageDoc },
        { id: 'qualitative-venn-layout-two-sets', label: 'Two-set regions', component: QualitativeVennLayoutTwoSetsDoc },
        { id: 'qualitative-venn-layout-three-sets', label: 'Three-set regions', component: QualitativeVennLayoutThreeSetsDoc },
        { id: 'qualitative-venn-layout-geometry', label: 'Use the supported geometry', component: QualitativeVennLayoutGeometryDoc },
        { id: 'qualitative-venn-layout-trusted-overlap', label: 'Keep overlap validation trusted', component: QualitativeVennLayoutTrustedOverlapDoc }
    ] as { id: string; label: string; component: unknown }[]
};
