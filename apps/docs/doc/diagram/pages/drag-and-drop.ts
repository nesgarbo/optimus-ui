import { DragAndDropUsageDoc } from '@/doc/diagram/drag-and-drop/usage-doc';
import { DragAndDropMoveOneOrSeveralNodesDoc } from '@/doc/diagram/drag-and-drop/move-one-or-several-nodes-doc';
import { DragAndDropStayWithinAContainerOrRejectAMoveDoc } from '@/doc/diagram/drag-and-drop/stay-within-a-container-or-reject-a-move-doc';
import { DragAndDropMoveBetweenOwnersDoc } from '@/doc/diagram/drag-and-drop/move-between-owners-doc';
import { DragAndDropCancelOrUndoDoc } from '@/doc/diagram/drag-and-drop/cancel-or-undo-doc';

/**
 * Page "Drag and Drop" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/drag-and-drop/`.
 */
export const DRAG_AND_DROP_PAGE = {
    id: 'drag-and-drop',
    label: 'Drag and Drop',
    group: 'interaction',
    description: 'Move one or several nodes, respect containment and editing policies, and cancel or undo a move.',
    children: [
        { id: 'drag-and-drop-usage', label: 'Usage', component: DragAndDropUsageDoc },
        { id: 'drag-and-drop-move-one-or-several-nodes', label: 'Move one or several nodes', component: DragAndDropMoveOneOrSeveralNodesDoc },
        { id: 'drag-and-drop-stay-within-a-container-or-reject-a-move', label: 'Stay within a container or reject a move', component: DragAndDropStayWithinAContainerOrRejectAMoveDoc },
        { id: 'drag-and-drop-move-between-owners', label: 'Move between owners', component: DragAndDropMoveBetweenOwnersDoc },
        { id: 'drag-and-drop-cancel-or-undo', label: 'Cancel or undo', component: DragAndDropCancelOrUndoDoc }
    ] as { id: string; label: string; component: unknown }[]
};
