import { WorkspacePlannerMakeRoomForTheNextProjectDoc } from '@/doc/diagram/workspace-planner/make-room-for-the-next-project-doc';
import { WorkspacePlannerFixedArchitectureUsefulEditingDoc } from '@/doc/diagram/workspace-planner/fixed-architecture-useful-editing-doc';
import { WorkspacePlannerWhatDiagramSuppliesDoc } from '@/doc/diagram/workspace-planner/what-diagram-supplies-doc';
import { WorkspacePlannerKeepFourKindsOfStateSeparateDoc } from '@/doc/diagram/workspace-planner/keep-four-kinds-of-state-separate-doc';
import { WorkspacePlannerAdaptTheExampleDoc } from '@/doc/diagram/workspace-planner/adapt-the-example-doc';

/**
 * Page "Workspace Planner" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/workspace-planner/`.
 */
export const WORKSPACE_PLANNER_PAGE = {
    id: 'workspace-planner',
    label: 'Workspace Planner',
    group: 'examples',
    description: 'Reconfigure a fictional creative studio with reusable symbols, transforms, layers and live capacity feedback.',
    children: [
        { id: 'workspace-planner-make-room-for-the-next-project', label: 'Make room for the next project', component: WorkspacePlannerMakeRoomForTheNextProjectDoc },
        { id: 'workspace-planner-fixed-architecture-useful-editing', label: 'Fixed architecture, useful editing', component: WorkspacePlannerFixedArchitectureUsefulEditingDoc },
        { id: 'workspace-planner-what-diagram-supplies', label: 'What Diagram supplies', component: WorkspacePlannerWhatDiagramSuppliesDoc },
        { id: 'workspace-planner-keep-four-kinds-of-state-separate', label: 'Keep four kinds of state separate', component: WorkspacePlannerKeepFourKindsOfStateSeparateDoc },
        { id: 'workspace-planner-adapt-the-example', label: 'Adapt the example', component: WorkspacePlannerAdaptTheExampleDoc }
    ] as { id: string; label: string; component: unknown }[]
};
