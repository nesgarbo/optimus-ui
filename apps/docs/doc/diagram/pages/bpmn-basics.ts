import { BpmnBasicsUsageDoc } from '@/doc/diagram/bpmn-basics/usage-doc';
import { BpmnBasicsStartWithASmallProcessDoc } from '@/doc/diagram/bpmn-basics/start-with-a-small-process-doc';
import { BpmnBasicsEditOneTaskDoc } from '@/doc/diagram/bpmn-basics/edit-one-task-doc';
import { BpmnBasicsAuthorAFlowDeliberatelyDoc } from '@/doc/diagram/bpmn-basics/author-a-flow-deliberately-doc';
import { BpmnBasicsCreateRecordsAndFlowsDoc } from '@/doc/diagram/bpmn-basics/create-records-and-flows-doc';
import { BpmnBasicsNodeAndFlowProfilesDoc } from '@/doc/diagram/bpmn-basics/node-and-flow-profiles-doc';
import { BpmnBasicsAuthoringApiAndFormOwnershipDoc } from '@/doc/diagram/bpmn-basics/authoring-api-and-form-ownership-doc';

/**
 * Page "BPMN Basics" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/bpmn-basics/`.
 */
export const BPMN_BASICS_PAGE = {
    id: 'bpmn-basics',
    label: 'BPMN Basics',
    group: 'notations',
    description: 'Create a small BPMN process and edit its tasks through the shared store and the BPMN inspector.',
    children: [
        { id: 'bpmn-basics-usage', label: 'Usage', component: BpmnBasicsUsageDoc },
        { id: 'bpmn-basics-start-with-a-small-process', label: 'Start with a small process', component: BpmnBasicsStartWithASmallProcessDoc },
        { id: 'bpmn-basics-edit-one-task', label: 'Edit one task', component: BpmnBasicsEditOneTaskDoc },
        { id: 'bpmn-basics-author-a-flow-deliberately', label: 'Author a flow deliberately', component: BpmnBasicsAuthorAFlowDeliberatelyDoc },
        { id: 'bpmn-basics-create-records-and-flows', label: 'Create records and flows', component: BpmnBasicsCreateRecordsAndFlowsDoc },
        { id: 'bpmn-basics-node-and-flow-profiles', label: 'Node and flow profiles', component: BpmnBasicsNodeAndFlowProfilesDoc },
        { id: 'bpmn-basics-authoring-api-and-form-ownership', label: 'Authoring API and form ownership', component: BpmnBasicsAuthoringApiAndFormOwnershipDoc }
    ] as { id: string; label: string; component: unknown }[]
};
