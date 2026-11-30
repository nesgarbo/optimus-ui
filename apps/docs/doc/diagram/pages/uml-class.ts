import { UmlClassUsageDoc } from '@/doc/diagram/uml-class/usage-doc';
import { UmlClassSmallClassifierDoc } from '@/doc/diagram/uml-class/small-classifier-doc';
import { UmlClassClassifierRowsDoc } from '@/doc/diagram/uml-class/classifier-rows-doc';
import { UmlClassRelationshipsDoc } from '@/doc/diagram/uml-class/relationships-doc';
import { UmlClassReferenceDoc } from '@/doc/diagram/uml-class/reference-doc';

/**
 * Page "UML Class" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/uml-class/`.
 */
export const UML_CLASS_PAGE = {
    id: 'uml-class',
    label: 'UML Class',
    group: 'notations',
    description: 'Author classifiers, ordered member compartments and typed relationships with stable row anchors.',
    children: [
        { id: 'uml-class-usage', label: 'Usage', component: UmlClassUsageDoc },
        { id: 'uml-class-small-classifier', label: 'Start with a classifier', component: UmlClassSmallClassifierDoc },
        { id: 'uml-class-classifier-rows', label: 'Edit members without rebinding relationships', component: UmlClassClassifierRowsDoc },
        { id: 'uml-class-relationships', label: 'Describe relationships', component: UmlClassRelationshipsDoc },
        { id: 'uml-class-reference', label: 'Classifier and member reference', component: UmlClassReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
