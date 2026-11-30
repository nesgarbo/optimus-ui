import { BpmnGatewaysUsageDoc } from '@/doc/diagram/bpmn-gateways/usage-doc';
import { BpmnGatewaysModelAnOrdinaryDecisionDoc } from '@/doc/diagram/bpmn-gateways/model-an-ordinary-decision-doc';
import { BpmnGatewaysWaitForModeledEventChoicesDoc } from '@/doc/diagram/bpmn-gateways/wait-for-modeled-event-choices-doc';
import { BpmnGatewaysModelAProcessEntryChoiceDoc } from '@/doc/diagram/bpmn-gateways/model-a-process-entry-choice-doc';
import { BpmnGatewaysRecordComplexActivationDoc } from '@/doc/diagram/bpmn-gateways/record-complex-activation-doc';
import { BpmnGatewaysGatewayReferenceDoc } from '@/doc/diagram/bpmn-gateways/gateway-reference-doc';

/**
 * Page "BPMN Gateways" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/bpmn-gateways/`.
 */
export const BPMN_GATEWAYS_PAGE = {
    id: 'bpmn-gateways',
    label: 'BPMN Gateways',
    group: 'notations',
    description: 'Separate ordinary branch choices from event-based gateways and descriptive Complex activation rules.',
    children: [
        { id: 'bpmn-gateways-usage', label: 'Usage', component: BpmnGatewaysUsageDoc },
        { id: 'bpmn-gateways-model-an-ordinary-decision', label: 'Model an ordinary decision', component: BpmnGatewaysModelAnOrdinaryDecisionDoc },
        { id: 'bpmn-gateways-wait-for-modeled-event-choices', label: 'Wait for modeled event choices', component: BpmnGatewaysWaitForModeledEventChoicesDoc },
        { id: 'bpmn-gateways-model-a-process-entry-choice', label: 'Model a process entry choice', component: BpmnGatewaysModelAProcessEntryChoiceDoc },
        { id: 'bpmn-gateways-record-complex-activation', label: 'Record Complex activation', component: BpmnGatewaysRecordComplexActivationDoc },
        { id: 'bpmn-gateways-gateway-reference', label: 'Gateway reference', component: BpmnGatewaysGatewayReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
