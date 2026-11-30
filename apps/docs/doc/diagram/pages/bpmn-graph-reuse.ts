import { BpmnGraphReuseUsageDoc } from '@/doc/diagram/bpmn-graph-reuse/usage-doc';
import { BpmnGraphReuseCopyAGraphWithItsDependenciesDoc } from '@/doc/diagram/bpmn-graph-reuse/copy-a-graph-with-its-dependencies-doc';
import { BpmnGraphReuseSaveTheGraphToAPaletteDoc } from '@/doc/diagram/bpmn-graph-reuse/save-the-graph-to-a-palette-doc';
import { BpmnGraphReuseDependencyCaptureAndRemappingReferenceDoc } from '@/doc/diagram/bpmn-graph-reuse/dependency-capture-and-remapping-reference-doc';
import { BpmnGraphReuseCrossProcessAndReferenceBoundariesDoc } from '@/doc/diagram/bpmn-graph-reuse/cross-process-and-reference-boundaries-doc';
import { BpmnGraphReuseTransactionStatusAndPolicyReferenceDoc } from '@/doc/diagram/bpmn-graph-reuse/transaction-status-and-policy-reference-doc';

/**
 * Page "BPMN Graph Reuse" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/bpmn-graph-reuse/`.
 */
export const BPMN_GRAPH_REUSE_PAGE = {
    id: 'bpmn-graph-reuse',
    label: 'BPMN Graph Reuse',
    group: 'notations',
    description: 'Copy or save semantic graph fragments with dependencies, explicit rejection and one shared history operation.',
    children: [
        { id: 'bpmn-graph-reuse-usage', label: 'Usage', component: BpmnGraphReuseUsageDoc },
        { id: 'bpmn-graph-reuse-copy-a-graph-with-its-dependencies', label: 'Copy a graph with its dependencies', component: BpmnGraphReuseCopyAGraphWithItsDependenciesDoc },
        { id: 'bpmn-graph-reuse-save-the-graph-to-a-palette', label: 'Save the graph to a palette', component: BpmnGraphReuseSaveTheGraphToAPaletteDoc },
        { id: 'bpmn-graph-reuse-dependency-capture-and-remapping-reference', label: 'Dependency capture and remapping reference', component: BpmnGraphReuseDependencyCaptureAndRemappingReferenceDoc },
        { id: 'bpmn-graph-reuse-cross-process-and-reference-boundaries', label: 'Cross-process and reference boundaries', component: BpmnGraphReuseCrossProcessAndReferenceBoundariesDoc },
        { id: 'bpmn-graph-reuse-transaction-status-and-policy-reference', label: 'Transaction, status and policy reference', component: BpmnGraphReuseTransactionStatusAndPolicyReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
