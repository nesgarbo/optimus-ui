import { BpmnDataAndGroupsUsageDoc } from '@/doc/diagram/bpmn-data-and-groups/usage-doc';
import { BpmnDataAndGroupsEditPageCatalogsWithoutSelectionDoc } from '@/doc/diagram/bpmn-data-and-groups/edit-page-catalogs-without-selection-doc';
import { BpmnDataAndGroupsEditLocalIoAndAssociationsDoc } from '@/doc/diagram/bpmn-data-and-groups/edit-local-io-and-associations-doc';
import { BpmnDataAndGroupsDataReferenceDoc } from '@/doc/diagram/bpmn-data-and-groups/data-reference-doc';
import { BpmnDataAndGroupsGroupVisuallyWithoutReparentingDoc } from '@/doc/diagram/bpmn-data-and-groups/group-visually-without-reparenting-doc';
import { BpmnDataAndGroupsCategoryAndGroupReferenceDoc } from '@/doc/diagram/bpmn-data-and-groups/category-and-group-reference-doc';

/**
 * Page "BPMN Data and Groups" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/bpmn-data-and-groups/`.
 */
export const BPMN_DATA_AND_GROUPS_PAGE = {
    id: 'bpmn-data-and-groups',
    label: 'BPMN Data and Groups',
    group: 'notations',
    description: 'Edit page catalogs without selection, bind data references and IO, and categorize visual Groups.',
    children: [
        { id: 'bpmn-data-and-groups-usage', label: 'Usage', component: BpmnDataAndGroupsUsageDoc },
        { id: 'bpmn-data-and-groups-edit-page-catalogs-without-selection', label: 'Edit page catalogs without selection', component: BpmnDataAndGroupsEditPageCatalogsWithoutSelectionDoc },
        { id: 'bpmn-data-and-groups-edit-local-io-and-associations', label: 'Edit local IO and associations', component: BpmnDataAndGroupsEditLocalIoAndAssociationsDoc },
        { id: 'bpmn-data-and-groups-data-reference', label: 'Data reference', component: BpmnDataAndGroupsDataReferenceDoc },
        { id: 'bpmn-data-and-groups-group-visually-without-reparenting', label: 'Group visually without reparenting', component: BpmnDataAndGroupsGroupVisuallyWithoutReparentingDoc },
        { id: 'bpmn-data-and-groups-category-and-group-reference', label: 'Category and Group reference', component: BpmnDataAndGroupsCategoryAndGroupReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
