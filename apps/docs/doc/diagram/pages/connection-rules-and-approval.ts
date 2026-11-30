import { ConnectionRulesAndApprovalUsageDoc } from '@/doc/diagram/connection-rules-and-approval/usage-doc';
import { ConnectionRulesAndApprovalCheckPortsAndAttachmentCapacityDoc } from '@/doc/diagram/connection-rules-and-approval/check-ports-and-attachment-capacity-doc';
import { ConnectionRulesAndApprovalRestrictTypesLoopsCyclesAndFreeEndpointsDoc } from '@/doc/diagram/connection-rules-and-approval/restrict-types-loops-cycles-and-free-endpoints-doc';
import { ConnectionRulesAndApprovalAskTheApplicationBeforeCommittingDoc } from '@/doc/diagram/connection-rules-and-approval/ask-the-application-before-committing-doc';
import { ConnectionRulesAndApprovalApprovalAndStoreAcknowledgementAreSeparateDoc } from '@/doc/diagram/connection-rules-and-approval/approval-and-store-acknowledgement-are-separate-doc';

/**
 * Page "Connection rules and approval" of the Diagram docs (connectors). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/connection-rules-and-approval/`.
 */
export const CONNECTION_RULES_AND_APPROVAL_PAGE = {
    id: 'connection-rules-and-approval',
    label: 'Connection rules and approval',
    group: 'connectors',
    description: 'Validate port direction, compatibility, capacity and topology, then resolve application approval by exact request ID.',
    children: [
        { id: 'connection-rules-and-approval-usage', label: 'Usage', component: ConnectionRulesAndApprovalUsageDoc },
        { id: 'connection-rules-and-approval-check-ports-and-attachment-capacity', label: 'Check ports and attachment capacity', component: ConnectionRulesAndApprovalCheckPortsAndAttachmentCapacityDoc },
        { id: 'connection-rules-and-approval-restrict-types-loops-cycles-and-free-endpoints', label: 'Restrict types, loops, cycles and free endpoints', component: ConnectionRulesAndApprovalRestrictTypesLoopsCyclesAndFreeEndpointsDoc },
        { id: 'connection-rules-and-approval-ask-the-application-before-committing', label: 'Ask the application before committing', component: ConnectionRulesAndApprovalAskTheApplicationBeforeCommittingDoc },
        { id: 'connection-rules-and-approval-approval-and-store-acknowledgement-are-separate', label: 'Approval and store acknowledgement are separate', component: ConnectionRulesAndApprovalApprovalAndStoreAcknowledgementAreSeparateDoc }
    ] as { id: string; label: string; component: unknown }[]
};
