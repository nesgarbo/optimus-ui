import { RotateUsageDoc } from '@/doc/diagram/rotate/usage-doc';
import { RotateDragACornerOrApplyAnExactAngleDoc } from '@/doc/diagram/rotate/drag-a-corner-or-apply-an-exact-angle-doc';
import { RotateRotateSeveralNodesAroundASharedCenterDoc } from '@/doc/diagram/rotate/rotate-several-nodes-around-a-shared-center-doc';
import { RotateRotateAParentWithoutRotatingItsChildTwiceDoc } from '@/doc/diagram/rotate/rotate-a-parent-without-rotating-its-child-twice-doc';
import { RotateCancelUndoAndPermissionsDoc } from '@/doc/diagram/rotate/cancel-undo-and-permissions-doc';

/**
 * Page "Rotate" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/rotate/`.
 */
export const ROTATE_PAGE = {
    id: 'rotate',
    label: 'Rotate',
    group: 'interaction',
    description: 'Rotate nodes with corner affordances or an exact angle, including supported selections and nested owners.',
    children: [
        { id: 'rotate-usage', label: 'Usage', component: RotateUsageDoc },
        { id: 'rotate-drag-a-corner-or-apply-an-exact-angle', label: 'Drag a corner or apply an exact angle', component: RotateDragACornerOrApplyAnExactAngleDoc },
        { id: 'rotate-rotate-several-nodes-around-a-shared-center', label: 'Rotate several nodes around a shared center', component: RotateRotateSeveralNodesAroundASharedCenterDoc },
        { id: 'rotate-rotate-a-parent-without-rotating-its-child-twice', label: 'Rotate a parent without rotating its child twice', component: RotateRotateAParentWithoutRotatingItsChildTwiceDoc },
        { id: 'rotate-cancel-undo-and-permissions', label: 'Cancel, undo and permissions', component: RotateCancelUndoAndPermissionsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
