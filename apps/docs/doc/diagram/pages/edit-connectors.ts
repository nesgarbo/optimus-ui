import { EditConnectorsUsageDoc } from '@/doc/diagram/edit-connectors/usage-doc';
import { EditConnectorsReconnectAnEndpointDoc } from '@/doc/diagram/edit-connectors/reconnect-an-endpoint-doc';
import { EditConnectorsMoveWaypointsAndOrthogonalSegmentsDoc } from '@/doc/diagram/edit-connectors/move-waypoints-and-orthogonal-segments-doc';
import { EditConnectorsReshapeABZierControlDoc } from '@/doc/diagram/edit-connectors/reshape-a-bezier-control-doc';
import { EditConnectorsPreviewHistoryAndRecoveryDoc } from '@/doc/diagram/edit-connectors/preview-history-and-recovery-doc';

/**
 * Page "Edit connectors" of the Diagram docs (connectors). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/edit-connectors/`.
 */
export const EDIT_CONNECTORS_PAGE = {
    id: 'edit-connectors',
    label: 'Edit connectors',
    group: 'connectors',
    description: 'Reconnect endpoints, move bends and B\u00e9zier controls, and recover from a rejected path edit.',
    children: [
        { id: 'edit-connectors-usage', label: 'Usage', component: EditConnectorsUsageDoc },
        { id: 'edit-connectors-reconnect-an-endpoint', label: 'Reconnect an endpoint', component: EditConnectorsReconnectAnEndpointDoc },
        { id: 'edit-connectors-move-waypoints-and-orthogonal-segments', label: 'Move waypoints and orthogonal segments', component: EditConnectorsMoveWaypointsAndOrthogonalSegmentsDoc },
        { id: 'edit-connectors-reshape-a-bezier-control', label: 'Reshape a B\u00e9zier control', component: EditConnectorsReshapeABZierControlDoc },
        { id: 'edit-connectors-preview-history-and-recovery', label: 'Preview, history and recovery', component: EditConnectorsPreviewHistoryAndRecoveryDoc }
    ] as { id: string; label: string; component: unknown }[]
};
