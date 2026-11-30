/**
 * The Entity Relationship profile: saved data of entities, fields and relationships. Datatypes and defaults are inert text; nothing
 * evaluates SQL or checks a key.
 */

export type DiagramErCardinality = '0..1' | '1..1' | '0..many' | '1..many';

export interface DiagramErField {
    id: string;
    name: string;
    leftPortId: string;
    rightPortId: string;
    datatype?: string;
    default?: string;
    /** All marked fields together form the entity's single (possibly composite) primary key. */
    primary?: boolean;
    /** Descriptive marker, not a validated foreign-key reference or field mapping. */
    foreign?: boolean;
    /** This individual field is unique. Composite unique groups are not modeled. */
    unique?: boolean;
    nullable: boolean;
}

export interface DiagramErEntity {
    kind: 'entity';
    name: string;
    headerId: string;
    fieldsId: string;
    collapsed?: boolean;
    fields: DiagramErField[];
}

export interface DiagramErRelationship {
    kind: 'relationship';
    /** Identifying expresses source-principal / target-dependent intent, not verified key propagation. */
    relationship: 'identifying' | 'non-identifying';
    name?: string;
    source: { cardinality: DiagramErCardinality; role?: string };
    target: { cardinality: DiagramErCardinality; role?: string };
}

export type DiagramErData = DiagramErEntity | DiagramErRelationship;
