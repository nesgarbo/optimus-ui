import { ControlledStateConnectionApprovalDoc } from '@/doc/diagram/controlled-state/connection-approval-doc';
import { ControlledStateManagedDoc } from '@/doc/diagram/controlled-state/managed-doc';
import { ControlledStateOwnershipDoc } from '@/doc/diagram/controlled-state/ownership-doc';
import { ControlledStateProposalsDoc } from '@/doc/diagram/controlled-state/proposals-doc';
import { ControlledStateReceiptsDoc } from '@/doc/diagram/controlled-state/receipts-doc';
import { ControlledStateResultsDoc } from '@/doc/diagram/controlled-state/results-doc';
import { ControlledStateSynchronizeDoc } from '@/doc/diagram/controlled-state/synchronize-doc';
import { ControlledStateUsageDoc } from '@/doc/diagram/controlled-state/usage-doc';

/**
 * Page "Controlled State" of the Diagram docs (data). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/controlled-state/`.
 */
export const CONTROLLED_STATE_PAGE = {
    id: 'controlled-state',
    label: 'Controlled State',
    group: 'data',
    description: 'Choose managed commits or an explicit host proposal protocol, and keep connection approval separate.',
    children: [
        { id: 'controlled-state-usage', label: 'Usage', component: ControlledStateUsageDoc },
        { id: 'controlled-state-ownership', label: 'Choose ownership', component: ControlledStateOwnershipDoc },
        { id: 'controlled-state-managed', label: 'Start with managed store edits', component: ControlledStateManagedDoc },
        { id: 'controlled-state-proposals', label: 'Propose, accept, reject or cancel', component: ControlledStateProposalsDoc },
        { id: 'controlled-state-receipts', label: 'Choose a receipt window', component: ControlledStateReceiptsDoc },
        { id: 'controlled-state-synchronize', label: 'Synchronize a newer host snapshot', component: ControlledStateSynchronizeDoc },
        { id: 'controlled-state-connection-approval', label: 'Approve connections separately', component: ControlledStateConnectionApprovalDoc },
        { id: 'controlled-state-results', label: 'Read results and clean up', component: ControlledStateResultsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
