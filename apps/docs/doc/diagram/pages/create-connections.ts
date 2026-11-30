import { CreateConnectionsUsageDoc } from '@/doc/diagram/create-connections/usage-doc';
import { CreateConnectionsDragBetweenPortsDoc } from '@/doc/diagram/create-connections/drag-between-ports-doc';
import { CreateConnectionsChooseBZierForTheNextConnectionDoc } from '@/doc/diagram/create-connections/choose-bezier-for-the-next-connection-doc';
import { CreateConnectionsExplicitConnectAndKeyboardInputDoc } from '@/doc/diagram/create-connections/explicit-connect-and-keyboard-input-doc';
import { CreateConnectionsPreviewRejectionAndCancellationDoc } from '@/doc/diagram/create-connections/preview-rejection-and-cancellation-doc';
import { CreateConnectionsChooseConnectorPaintOrderDoc } from '@/doc/diagram/create-connections/choose-connector-paint-order-doc';

/**
 * Page "Create connections" of the Diagram docs (connectors). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/create-connections/`.
 */
export const CREATE_CONNECTIONS_PAGE = {
    id: 'create-connections',
    label: 'Create connections',
    group: 'connectors',
    description: 'Create connectors by dragging ports, using Connect, or using the keyboard, and choose the next path type.',
    children: [
        { id: 'create-connections-usage', label: 'Usage', component: CreateConnectionsUsageDoc },
        { id: 'create-connections-drag-between-ports', label: 'Drag between ports', component: CreateConnectionsDragBetweenPortsDoc },
        { id: 'create-connections-choose-bezier-for-the-next-connection', label: 'Choose B\u00e9zier for the next connection', component: CreateConnectionsChooseBZierForTheNextConnectionDoc },
        { id: 'create-connections-explicit-connect-and-keyboard-input', label: 'Explicit Connect and keyboard input', component: CreateConnectionsExplicitConnectAndKeyboardInputDoc },
        { id: 'create-connections-preview-rejection-and-cancellation', label: 'Preview, rejection and cancellation', component: CreateConnectionsPreviewRejectionAndCancellationDoc },
        { id: 'create-connections-choose-connector-paint-order', label: 'Choose connector paint order', component: CreateConnectionsChooseConnectorPaintOrderDoc }
    ] as { id: string; label: string; component: unknown }[]
};
