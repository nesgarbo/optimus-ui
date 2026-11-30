import { ShapesUsageDoc } from '@/doc/diagram/shapes/usage-doc';
import { ShapesBasicGeometryDoc } from '@/doc/diagram/shapes/basic-geometry-doc';
import { ShapesGeometryAndFlowchartArtworkDoc } from '@/doc/diagram/shapes/geometry-and-flowchart-artwork-doc';
import { ShapesThemeDefaultsAndAuthoredPaintsDoc } from '@/doc/diagram/shapes/theme-defaults-and-authored-paints-doc';

/**
 * Page "Shapes" of the Diagram docs (nodes). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/shapes/`.
 */
export const SHAPES_PAGE = {
    id: 'shapes',
    label: 'Shapes',
    group: 'nodes',
    description: 'Choose rectangle, ellipse or diamond geometry, size and rotate nodes, and use symbols for richer artwork.',
    children: [
        { id: 'shapes-usage', label: 'Usage', component: ShapesUsageDoc },
        { id: 'shapes-basic-geometry', label: 'Basic geometry', component: ShapesBasicGeometryDoc },
        { id: 'shapes-geometry-and-flowchart-artwork', label: 'Geometry and flowchart artwork', component: ShapesGeometryAndFlowchartArtworkDoc },
        { id: 'shapes-theme-defaults-and-authored-paints', label: 'Theme defaults and authored paints', component: ShapesThemeDefaultsAndAuthoredPaintsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
