import { GeometryAndMeasurementUsageDoc } from '@/doc/diagram/geometry-and-measurement/usage-doc';
import { GeometryAndMeasurementMeasureIntrinsicContentAndAPortDoc } from '@/doc/diagram/geometry-and-measurement/measure-intrinsic-content-and-a-port-doc';
import { GeometryAndMeasurementReadTheAppropriateBoundsDoc } from '@/doc/diagram/geometry-and-measurement/read-the-appropriate-bounds-doc';
import { GeometryAndMeasurementInvalidateAndCleanUpMeasurementsDoc } from '@/doc/diagram/geometry-and-measurement/invalidate-and-clean-up-measurements-doc';
import { GeometryAndMeasurementSupplyPresentationGeometryDeliberatelyDoc } from '@/doc/diagram/geometry-and-measurement/supply-presentation-geometry-deliberately-doc';

/**
 * Page "Geometry and measurement" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/geometry-and-measurement/`.
 */
export const GEOMETRY_AND_MEASUREMENT_PAGE = {
    id: 'geometry-and-measurement',
    label: 'Geometry and measurement',
    group: 'customization',
    description: 'Separate saved geometry from measured content, port positions and scene overrides.',
    children: [
        { id: 'geometry-and-measurement-usage', label: 'Usage', component: GeometryAndMeasurementUsageDoc },
        { id: 'geometry-and-measurement-measure-intrinsic-content-and-a-port', label: 'Measure intrinsic content and a port', component: GeometryAndMeasurementMeasureIntrinsicContentAndAPortDoc },
        { id: 'geometry-and-measurement-read-the-appropriate-bounds', label: 'Read the appropriate bounds', component: GeometryAndMeasurementReadTheAppropriateBoundsDoc },
        { id: 'geometry-and-measurement-invalidate-and-clean-up-measurements', label: 'Invalidate and clean up measurements', component: GeometryAndMeasurementInvalidateAndCleanUpMeasurementsDoc },
        { id: 'geometry-and-measurement-supply-presentation-geometry-deliberately', label: 'Supply presentation geometry deliberately', component: GeometryAndMeasurementSupplyPresentationGeometryDeliberatelyDoc }
    ] as { id: string; label: string; component: unknown }[]
};
