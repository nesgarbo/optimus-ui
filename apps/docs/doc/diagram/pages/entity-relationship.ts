import { EntityRelationshipUsageDoc } from '@/doc/diagram/entity-relationship/usage-doc';
import { EntityRelationshipSmallEntitiesDoc } from '@/doc/diagram/entity-relationship/small-entities-doc';
import { EntityRelationshipEntityFieldsDoc } from '@/doc/diagram/entity-relationship/entity-fields-doc';
import { EntityRelationshipRelationshipsDoc } from '@/doc/diagram/entity-relationship/relationships-doc';
import { EntityRelationshipReferenceDoc } from '@/doc/diagram/entity-relationship/reference-doc';

/**
 * Page "Entity Relationship" of the Diagram docs (notations). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/entity-relationship/`.
 */
export const ENTITY_RELATIONSHIP_PAGE = {
    id: 'entity-relationship',
    label: 'Entity Relationship',
    group: 'notations',
    description: 'Author entities, ordered fields, descriptive keys and cardinality relationships with stable row bindings.',
    children: [
        { id: 'entity-relationship-usage', label: 'Usage', component: EntityRelationshipUsageDoc },
        { id: 'entity-relationship-small-entities', label: 'Start with two entities', component: EntityRelationshipSmallEntitiesDoc },
        { id: 'entity-relationship-entity-fields', label: 'Keep field identities while editing', component: EntityRelationshipEntityFieldsDoc },
        { id: 'entity-relationship-relationships', label: 'Describe a relationship and its ends', component: EntityRelationshipRelationshipsDoc },
        { id: 'entity-relationship-reference', label: 'Entity and field reference', component: EntityRelationshipReferenceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
