import { BpmnPoolsAndMessagesUsageDoc } from '@/doc/diagram/bpmn-pools-and-messages/usage-doc';
import { BpmnPoolsAndMessagesConnectTwoParticipantsDoc } from '@/doc/diagram/bpmn-pools-and-messages/connect-two-participants-doc';
import { BpmnPoolsAndMessagesParticipantReferenceDoc } from '@/doc/diagram/bpmn-pools-and-messages/participant-reference-doc';
import { BpmnPoolsAndMessagesMessageFlowReferenceDoc } from '@/doc/diagram/bpmn-pools-and-messages/message-flow-reference-doc';

/**
 * Page "BPMN Pools and Messages" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/bpmn-pools-and-messages/`.
 */
export const BPMN_POOLS_AND_MESSAGES_PAGE = {
    id: 'bpmn-pools-and-messages',
    label: 'BPMN Pools and Messages',
    group: 'notations',
    description: 'Create participants and lanes, preserve process scope and edit message envelopes between pools.',
    children: [
        { id: 'bpmn-pools-and-messages-usage', label: 'Usage', component: BpmnPoolsAndMessagesUsageDoc },
        { id: 'bpmn-pools-and-messages-connect-two-participants', label: 'Connect two participants', component: BpmnPoolsAndMessagesConnectTwoParticipantsDoc },
        { id: 'bpmn-pools-and-messages-participant-reference', label: 'Participant reference', component: BpmnPoolsAndMessagesParticipantReferenceDoc },
        { id: 'bpmn-pools-and-messages-message-flow-reference', label: 'Message flow reference', component: BpmnPoolsAndMessagesMessageFlowReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
