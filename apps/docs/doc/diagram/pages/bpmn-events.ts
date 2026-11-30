import { BpmnEventsUsageDoc } from '@/doc/diagram/bpmn-events/usage-doc';
import { BpmnEventsCompareEventPositionsDoc } from '@/doc/diagram/bpmn-events/compare-event-positions-doc';
import { BpmnEventsAttachABoundaryEventDoc } from '@/doc/diagram/bpmn-events/attach-a-boundary-event-doc';
import { BpmnEventsHandleAnEventSubprocessDoc } from '@/doc/diagram/bpmn-events/handle-an-event-subprocess-doc';
import { BpmnEventsDefineCompositeEventsDoc } from '@/doc/diagram/bpmn-events/define-composite-events-doc';
import { BpmnEventsPairLinkEventsDoc } from '@/doc/diagram/bpmn-events/pair-link-events-doc';
import { BpmnEventsModelCompensationDoc } from '@/doc/diagram/bpmn-events/model-compensation-doc';
import { BpmnEventsEventReferenceDoc } from '@/doc/diagram/bpmn-events/event-reference-doc';

/**
 * Page "BPMN Events" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/bpmn-events/`.
 */
export const BPMN_EVENTS_PAGE = {
    id: 'bpmn-events',
    label: 'BPMN Events',
    group: 'notations',
    description: 'Author event positions, attached boundaries, composite definitions, Link pairs and compensation relationships.',
    children: [
        { id: 'bpmn-events-usage', label: 'Usage', component: BpmnEventsUsageDoc },
        { id: 'bpmn-events-compare-event-positions', label: 'Compare event positions', component: BpmnEventsCompareEventPositionsDoc },
        { id: 'bpmn-events-attach-a-boundary-event', label: 'Attach a boundary event', component: BpmnEventsAttachABoundaryEventDoc },
        { id: 'bpmn-events-handle-an-event-subprocess', label: 'Handle an event subprocess', component: BpmnEventsHandleAnEventSubprocessDoc },
        { id: 'bpmn-events-define-composite-events', label: 'Define composite events', component: BpmnEventsDefineCompositeEventsDoc },
        { id: 'bpmn-events-pair-link-events', label: 'Pair Link events', component: BpmnEventsPairLinkEventsDoc },
        { id: 'bpmn-events-model-compensation', label: 'Model compensation', component: BpmnEventsModelCompensationDoc },
        { id: 'bpmn-events-event-reference', label: 'Event reference', component: BpmnEventsEventReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
