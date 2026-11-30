import { BpmnActivitiesUsageDoc } from '@/doc/diagram/bpmn-activities/usage-doc';
import { BpmnActivitiesChooseATaskTypeDoc } from '@/doc/diagram/bpmn-activities/choose-a-task-type-doc';
import { BpmnActivitiesOwnANestedProcessDoc } from '@/doc/diagram/bpmn-activities/own-a-nested-process-doc';
import { BpmnActivitiesReferenceAReusableProcessPageDoc } from '@/doc/diagram/bpmn-activities/reference-a-reusable-process-page-doc';
import { BpmnActivitiesDescribeAdHocWorkAndLoopsDoc } from '@/doc/diagram/bpmn-activities/describe-ad-hoc-work-and-loops-doc';
import { BpmnActivitiesActivityReferenceDoc } from '@/doc/diagram/bpmn-activities/activity-reference-doc';

/**
 * Page "BPMN Activities" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/bpmn-activities/`.
 */
export const BPMN_ACTIVITIES_PAGE = {
    id: 'bpmn-activities',
    label: 'BPMN Activities',
    group: 'notations',
    description: 'Edit tasks, nested subprocesses, same-model calls and descriptive loop profiles.',
    children: [
        { id: 'bpmn-activities-usage', label: 'Usage', component: BpmnActivitiesUsageDoc },
        { id: 'bpmn-activities-choose-a-task-type', label: 'Choose a task type', component: BpmnActivitiesChooseATaskTypeDoc },
        { id: 'bpmn-activities-own-a-nested-process', label: 'Own a nested process', component: BpmnActivitiesOwnANestedProcessDoc },
        { id: 'bpmn-activities-reference-a-reusable-process-page', label: 'Reference a reusable process page', component: BpmnActivitiesReferenceAReusableProcessPageDoc },
        { id: 'bpmn-activities-describe-ad-hoc-work-and-loops', label: 'Describe ad-hoc work and loops', component: BpmnActivitiesDescribeAdHocWorkAndLoopsDoc },
        { id: 'bpmn-activities-activity-reference', label: 'Activity reference', component: BpmnActivitiesActivityReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
