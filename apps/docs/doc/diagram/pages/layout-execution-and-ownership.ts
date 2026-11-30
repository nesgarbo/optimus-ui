import { LayoutExecutionAndOwnershipUsageDoc } from '@/doc/diagram/layout-execution-and-ownership/usage-doc';
import { LayoutExecutionAndOwnershipRunAndStateDoc } from '@/doc/diagram/layout-execution-and-ownership/run-and-state-doc';
import { LayoutExecutionAndOwnershipWorkerAssetDoc } from '@/doc/diagram/layout-execution-and-ownership/worker-asset-doc';
import { LayoutExecutionAndOwnershipStaleResultsDoc } from '@/doc/diagram/layout-execution-and-ownership/stale-results-doc';
import { LayoutExecutionAndOwnershipProviderExecutorDoc } from '@/doc/diagram/layout-execution-and-ownership/provider-executor-doc';
import { LayoutExecutionAndOwnershipUndoLifecycleDoc } from '@/doc/diagram/layout-execution-and-ownership/undo-lifecycle-doc';
import { LayoutExecutionAndOwnershipCapacityDoc } from '@/doc/diagram/layout-execution-and-ownership/capacity-doc';

/**
 * Page "Layout Execution and Ownership" of the Diagram docs (layouts). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/layout-execution-and-ownership/`.
 */
export const LAYOUT_EXECUTION_AND_OWNERSHIP_PAGE = {
    id: 'layout-execution-and-ownership',
    label: 'Layout Execution and Ownership',
    group: 'layouts',
    description: 'Run and cancel explicitly, own worker delivery, reject stale input and keep layout changes in one Undo unit.',
    children: [
        { id: 'layout-execution-and-ownership-usage', label: 'Usage', component: LayoutExecutionAndOwnershipUsageDoc },
        { id: 'layout-execution-and-ownership-run-and-state', label: 'Run locally and read state', component: LayoutExecutionAndOwnershipRunAndStateDoc },
        { id: 'layout-execution-and-ownership-worker-asset', label: 'Own a real worker asset', component: LayoutExecutionAndOwnershipWorkerAssetDoc },
        { id: 'layout-execution-and-ownership-stale-results', label: 'Reject stale model and geometry results', component: LayoutExecutionAndOwnershipStaleResultsDoc },
        { id: 'layout-execution-and-ownership-provider-executor', label: 'Implement a provider or executor', component: LayoutExecutionAndOwnershipProviderExecutorDoc },
        { id: 'layout-execution-and-ownership-undo-lifecycle', label: 'One-step Undo and lifecycle', component: LayoutExecutionAndOwnershipUndoLifecycleDoc },
        { id: 'layout-execution-and-ownership-capacity', label: 'Capacity and performance', component: LayoutExecutionAndOwnershipCapacityDoc }
    ] as { id: string; label: string; component: unknown }[]
};
