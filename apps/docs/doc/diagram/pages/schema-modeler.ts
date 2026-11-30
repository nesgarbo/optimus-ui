import { SchemaModelerEditTheOrderModelDoc } from '@/doc/diagram/schema-modeler/edit-the-order-model-doc';
import { SchemaModelerUsageDoc } from '@/doc/diagram/schema-modeler/usage-doc';
import { SchemaModelerKeepSemanticEditsInTheErOwnerDoc } from '@/doc/diagram/schema-modeler/keep-semantic-edits-in-the-er-owner-doc';
import { SchemaModelerAdaptTheExampleDoc } from '@/doc/diagram/schema-modeler/adapt-the-example-doc';

/**
 * Page "Schema Modeler" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/schema-modeler/`.
 */
export const SCHEMA_MODELER_PAGE = {
    id: 'schema-modeler',
    label: 'Schema Modeler',
    group: 'examples',
    description: 'Edit an order model with ER entities, field ports, relationships and copied semantic forms.',
    children: [
        { id: 'schema-modeler-edit-the-order-model', label: 'Edit the order model', component: SchemaModelerEditTheOrderModelDoc },
        { id: 'schema-modeler-usage', label: 'Usage', component: SchemaModelerUsageDoc },
        { id: 'schema-modeler-keep-semantic-edits-in-the-er-owner', label: 'Keep semantic edits in the ER owner', component: SchemaModelerKeepSemanticEditsInTheErOwnerDoc },
        { id: 'schema-modeler-adapt-the-example', label: 'Adapt the example', component: SchemaModelerAdaptTheExampleDoc }
    ] as { id: string; label: string; component: unknown }[]
};
