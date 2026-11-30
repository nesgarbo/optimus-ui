import { ConnectorPathsUsageDoc } from '@/doc/diagram/connector-paths/usage-doc';
import { ConnectorPathsStraightJoinTwoEndpointsDoc } from '@/doc/diagram/connector-paths/straight-join-two-endpoints-doc';
import { ConnectorPathsPolylineAuthorEachBendDoc } from '@/doc/diagram/connector-paths/polyline-author-each-bend-doc';
import { ConnectorPathsOrthogonalFollowWorldAxesDoc } from '@/doc/diagram/connector-paths/orthogonal-follow-world-axes-doc';
import { ConnectorPathsBZierShapeOneCubicSpanDoc } from '@/doc/diagram/connector-paths/bezier-shape-one-cubic-span-doc';
import { ConnectorPathsCompareAndConvertASavedPathDoc } from '@/doc/diagram/connector-paths/compare-and-convert-a-saved-path-doc';
import { ConnectorPathsUseTheCorrectCoordinateSpaceDoc } from '@/doc/diagram/connector-paths/use-the-correct-coordinate-space-doc';

/**
 * Page "Connector paths" of the Diagram docs (connectors). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/connector-paths/`.
 */
export const CONNECTOR_PATHS_PAGE = {
    id: 'connector-paths',
    label: 'Connector paths',
    group: 'connectors',
    description: 'Choose straight, polyline, orthogonal or B\u00e9zier geometry and convert an existing connector safely.',
    children: [
        { id: 'connector-paths-usage', label: 'Usage', component: ConnectorPathsUsageDoc },
        { id: 'connector-paths-straight-join-two-endpoints', label: 'Straight: join two endpoints', component: ConnectorPathsStraightJoinTwoEndpointsDoc },
        { id: 'connector-paths-polyline-author-each-bend', label: 'Polyline: author each bend', component: ConnectorPathsPolylineAuthorEachBendDoc },
        { id: 'connector-paths-orthogonal-follow-world-axes', label: 'Orthogonal: follow world axes', component: ConnectorPathsOrthogonalFollowWorldAxesDoc },
        { id: 'connector-paths-bezier-shape-one-cubic-span', label: 'B\u00e9zier: shape one cubic span', component: ConnectorPathsBZierShapeOneCubicSpanDoc },
        { id: 'connector-paths-compare-and-convert-a-saved-path', label: 'Compare and convert a saved path', component: ConnectorPathsCompareAndConvertASavedPathDoc },
        { id: 'connector-paths-use-the-correct-coordinate-space', label: 'Use the correct coordinate space', component: ConnectorPathsUseTheCorrectCoordinateSpaceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
