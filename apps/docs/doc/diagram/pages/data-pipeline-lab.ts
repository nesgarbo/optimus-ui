import { DataPipelineLabWorkbenchDoc } from '@/doc/diagram/data-pipeline-lab/follow-an-order-through-the-workbench-doc';
import { DataPipelineLabResponsibilitiesDoc } from '@/doc/diagram/data-pipeline-lab/diagram-and-host-responsibilities-doc';
import { DataPipelineLabLifecycleDoc } from '@/doc/diagram/data-pipeline-lab/state-and-lifecycle-doc';
import { DataPipelineLabAdaptDoc } from '@/doc/diagram/data-pipeline-lab/copy-and-adapt-doc';

/**
 * Page "Data Pipeline Lab" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/data-pipeline-lab/`.
 */
export const DATA_PIPELINE_LAB_PAGE = {
    id: 'data-pipeline-lab',
    label: 'Data Pipeline Lab',
    group: 'examples',
    description: 'Join fictional orders to a catalog, split accepted and review paths, and trace exact revenue through an editable graph.',
    children: [
        { id: 'data-pipeline-lab-follow-an-order-through-the-workbench', label: 'Follow an order through the workbench', component: DataPipelineLabWorkbenchDoc },
        { id: 'data-pipeline-lab-diagram-and-host-responsibilities', label: 'Diagram and host responsibilities', component: DataPipelineLabResponsibilitiesDoc },
        { id: 'data-pipeline-lab-state-and-lifecycle', label: 'State and lifecycle', component: DataPipelineLabLifecycleDoc },
        { id: 'data-pipeline-lab-copy-and-adapt', label: 'Copy and adapt', component: DataPipelineLabAdaptDoc }
    ] as { id: string; label: string; component: unknown }[]
};
