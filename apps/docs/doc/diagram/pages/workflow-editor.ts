import { WorkflowEditorReviewAndChangeTheWorkflowDoc } from '@/doc/diagram/workflow-editor/review-and-change-the-workflow-doc';
import { WorkflowEditorUsageDoc } from '@/doc/diagram/workflow-editor/usage-doc';
import { WorkflowEditorUiCompositionDoc } from '@/doc/diagram/workflow-editor/ui-composition-doc';
import { WorkflowEditorComposeAroundOneOwnerDoc } from '@/doc/diagram/workflow-editor/compose-around-one-owner-doc';
import { WorkflowEditorAdaptTheExampleDoc } from '@/doc/diagram/workflow-editor/adapt-the-example-doc';

/**
 * Page "Workflow Editor" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/workflow-editor/`.
 */
export const WORKFLOW_EDITOR_PAGE = {
    id: 'workflow-editor',
    label: 'Workflow Editor',
    group: 'examples',
    description: 'Compose a service-review drawing with a palette, toolbar, workspace and inspector.',
    children: [
        { id: 'workflow-editor-review-and-change-the-workflow', label: 'Review and change the workflow', component: WorkflowEditorReviewAndChangeTheWorkflowDoc },
        { id: 'workflow-editor-usage', label: 'Usage', component: WorkflowEditorUsageDoc },
        { id: 'workflow-editor-ui-composition', label: 'UI Composition', component: WorkflowEditorUiCompositionDoc },
        { id: 'workflow-editor-compose-around-one-owner', label: 'Compose around one owner', component: WorkflowEditorComposeAroundOneOwnerDoc },
        { id: 'workflow-editor-adapt-the-example', label: 'Adapt the example', component: WorkflowEditorAdaptTheExampleDoc }
    ] as { id: string; label: string; component: unknown }[]
};
