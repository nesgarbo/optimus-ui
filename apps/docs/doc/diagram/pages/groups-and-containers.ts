import { GroupsFramesDoc } from '@/doc/diagram/groups-and-containers/frames-doc';
import { GroupsHistoryDoc } from '@/doc/diagram/groups-and-containers/history-doc';
import { GroupsOwnershipDoc } from '@/doc/diagram/groups-and-containers/ownership-doc';
import { GroupsPoliciesDoc } from '@/doc/diagram/groups-and-containers/policies-doc';
import { GroupsUsageDoc } from '@/doc/diagram/groups-and-containers/usage-doc';

/**
 * Page "Groups and containers" of the Diagram docs (organization). Sections are the demos of the page, in the order of the original docs; each
 * one is a standalone `*-doc.ts` in `doc/diagram/groups-and-containers/`.
 */
export const GROUPS_AND_CONTAINERS_PAGE = {
    id: 'groups-and-containers',
    label: 'Groups and containers',
    group: 'organization',
    description: 'Change structural ownership while preserving world placement, and distinguish containers from visual frames.',
    children: [
        { id: 'groups-and-containers-usage', label: 'Usage', component: GroupsUsageDoc },
        { id: 'groups-and-containers-ownership', label: 'Group and transfer without moving world geometry', component: GroupsOwnershipDoc },
        { id: 'groups-and-containers-policies', label: 'Compare sizing, clipping, containment and collapse', component: GroupsPoliciesDoc },
        { id: 'groups-and-containers-frames', label: 'Draw a frame without structural ownership', component: GroupsFramesDoc },
        { id: 'groups-and-containers-history', label: 'Ownership, permissions and history', component: GroupsHistoryDoc }
    ] as { id: string; label: string; component: unknown }[]
};
