import { PermissionsAvailabilityDoc } from '@/doc/diagram/permissions/availability-doc';
import { PermissionsInheritedDoc } from '@/doc/diagram/permissions/inherited-doc';
import { PermissionsReadOnlyDoc } from '@/doc/diagram/permissions/read-only-doc';
import { PermissionsRecordDoc } from '@/doc/diagram/permissions/record-doc';
import { PermissionsUsageDoc } from '@/doc/diagram/permissions/usage-doc';

/**
 * Page "Permissions" of the Diagram docs (interaction). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/permissions/`.
 */
export const PERMISSIONS_PAGE = {
    id: 'permissions',
    label: 'Permissions',
    group: 'interaction',
    description: 'Control editing with read-only mode, record constraints and inherited locks, and explain rejected actions.',
    children: [
        { id: 'permissions-usage', label: 'Usage', component: PermissionsUsageDoc },
        { id: 'permissions-read-only', label: 'Make the canvas read-only', component: PermissionsReadOnlyDoc },
        { id: 'permissions-record', label: 'Restrict one record', component: PermissionsRecordDoc },
        { id: 'permissions-inherited', label: 'Respect owning locks', component: PermissionsInheritedDoc },
        { id: 'permissions-availability', label: 'Availability, rejection and policy changes', component: PermissionsAvailabilityDoc }
    ] as { id: string; label: string; component: unknown }[]
};
