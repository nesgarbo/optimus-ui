import { DataAttributesIdentityDoc } from '@/doc/diagram/data-attributes/identity-doc';
import { DataAttributesImportDoc } from '@/doc/diagram/data-attributes/import-doc';
import { DataAttributesStateDoc } from '@/doc/diagram/data-attributes/state-doc';
import { DataAttributesStylingDoc } from '@/doc/diagram/data-attributes/styling-doc';
import { DataAttributesTestingDoc } from '@/doc/diagram/data-attributes/testing-doc';

/**
 * Page "Data Attributes" of the Diagram docs (reference). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/data-attributes/`.
 */
export const DATA_ATTRIBUTES_PAGE = {
    id: 'data-attributes',
    label: 'Data Attributes',
    group: 'reference',
    description: 'Use rendering identity and state attributes for targeted styles and browser assertions.',
    children: [
        { id: 'data-attributes-import', label: 'Import', component: DataAttributesImportDoc },
        { id: 'data-attributes-identity', label: 'Identity Attributes', component: DataAttributesIdentityDoc },
        { id: 'data-attributes-state', label: 'State and Interaction Attributes', component: DataAttributesStateDoc },
        { id: 'data-attributes-styling', label: 'Styling', component: DataAttributesStylingDoc },
        { id: 'data-attributes-testing', label: 'Testing', component: DataAttributesTestingDoc }
    ] as { id: string; label: string; component: unknown }[]
};
