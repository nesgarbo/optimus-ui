import { DataBindingAsyncDoc } from '@/doc/diagram/data-binding/async-doc';
import { DataBindingFlatDoc } from '@/doc/diagram/data-binding/flat-doc';
import { DataBindingHierarchyDoc } from '@/doc/diagram/data-binding/hierarchy-doc';
import { DataBindingMappingDoc } from '@/doc/diagram/data-binding/mapping-doc';
import { DataBindingOutcomesDoc } from '@/doc/diagram/data-binding/outcomes-doc';
import { DataBindingOwnedFieldsDoc } from '@/doc/diagram/data-binding/owned-fields-doc';
import { DataBindingUsageDoc } from '@/doc/diagram/data-binding/usage-doc';
import { DataBindingWriterDoc } from '@/doc/diagram/data-binding/writer-doc';

/**
 * Page "Data Binding" of the Diagram docs (data). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/data-binding/`.
 */
export const DATA_BINDING_PAGE = {
    id: 'data-binding',
    label: 'Data Binding',
    group: 'data',
    description: 'Map business records into a stable Diagram store and connect application-owned loaders and writers.',
    children: [
        { id: 'data-binding-usage', label: 'Usage', component: DataBindingUsageDoc },
        { id: 'data-binding-flat', label: 'Map flat records with stable business IDs', component: DataBindingFlatDoc },
        { id: 'data-binding-owned-fields', label: 'Choose source-owned fields', component: DataBindingOwnedFieldsDoc },
        { id: 'data-binding-hierarchy', label: 'Map containment, trees and relationships', component: DataBindingHierarchyDoc },
        { id: 'data-binding-mapping', label: 'Mapping members and limits', component: DataBindingMappingDoc },
        { id: 'data-binding-async', label: 'Load asynchronously, retry and cancel', component: DataBindingAsyncDoc },
        { id: 'data-binding-writer', label: 'Write through an application-owned provider', component: DataBindingWriterDoc },
        { id: 'data-binding-outcomes', label: 'Read outcomes and dispose ownership', component: DataBindingOutcomesDoc }
    ] as { id: string; label: string; component: unknown }[]
};
