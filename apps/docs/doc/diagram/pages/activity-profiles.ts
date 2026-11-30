import { ActivityProfilesUsageDoc } from '@/doc/diagram/activity-profiles/usage-doc';
import { ActivityProfilesEventActionsDoc } from '@/doc/diagram/activity-profiles/event-actions-doc';
import { ActivityProfilesStructuredOwnershipDoc } from '@/doc/diagram/activity-profiles/structured-ownership-doc';
import { ActivityProfilesPartitionsNotesDoc } from '@/doc/diagram/activity-profiles/partitions-notes-doc';
import { ActivityProfilesExceptionHandlersDoc } from '@/doc/diagram/activity-profiles/exception-handlers-doc';
import { ActivityProfilesReferenceDoc } from '@/doc/diagram/activity-profiles/reference-doc';

/**
 * Page "Activity Profiles" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/activity-profiles/`.
 */
export const ACTIVITY_PROFILES_PAGE = {
    id: 'activity-profiles',
    label: 'Activity Profiles',
    group: 'notations',
    description: 'Model event actions, structured ownership, independent partitions, notes and exception handlers.',
    children: [
        { id: 'activity-profiles-usage', label: 'Usage', component: ActivityProfilesUsageDoc },
        { id: 'activity-profiles-event-actions', label: 'Describe send and accept actions', component: ActivityProfilesEventActionsDoc },
        { id: 'activity-profiles-structured-ownership', label: 'Own a structured Activity', component: ActivityProfilesStructuredOwnershipDoc },
        { id: 'activity-profiles-partitions-notes', label: 'Keep partitions separate from ownership', component: ActivityProfilesPartitionsNotesDoc },
        { id: 'activity-profiles-exception-handlers', label: 'Describe an exception handler', component: ActivityProfilesExceptionHandlersDoc },
        { id: 'activity-profiles-reference', label: 'Profile editing reference', component: ActivityProfilesReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
