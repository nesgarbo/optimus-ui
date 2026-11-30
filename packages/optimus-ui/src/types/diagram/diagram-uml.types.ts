/**
 * The UML Class profile: saved data of classifiers, members and relationships. It is descriptive: types, defaults and signatures are inert
 * text; nothing resolves a type or evaluates an expression.
 */

/** Descriptive UML class-diagram visibility. */
export type DiagramUmlVisibility = 'public' | 'private' | 'protected' | 'package';

/** The identity every member row has: its own ID and the IDs of its left and right physical ports. */
export interface DiagramUmlRowIdentity {
    id: string;
    name: string;
    leftPortId: string;
    rightPortId: string;
}

export interface DiagramUmlAttribute extends DiagramUmlRowIdentity {
    kind: 'attribute';
    visibility: DiagramUmlVisibility;
    type?: string;
    default?: string;
    static?: boolean;
}

export interface DiagramUmlOperation extends DiagramUmlRowIdentity {
    kind: 'operation';
    visibility: DiagramUmlVisibility;
    parameters: { name: string; type?: string; direction?: 'in' | 'out' | 'inout'; default?: string }[];
    returnType?: string;
    static?: boolean;
    abstract?: boolean;
}

export interface DiagramUmlLiteral extends DiagramUmlRowIdentity {
    kind: 'literal';
}

export type DiagramUmlRow = DiagramUmlAttribute | DiagramUmlOperation | DiagramUmlLiteral;

export interface DiagramUmlClassifier {
    kind: 'class' | 'interface' | 'enumeration';
    name: string;
    stereotype?: string;
    abstract?: boolean;
    headerId: string;
    compartments: { id: string; kind: 'attributes' | 'operations' | 'literals'; collapsed?: boolean; rows: DiagramUmlRow[] }[];
}

export interface DiagramUmlRelationship {
    kind: 'relationship';
    relationship: 'association' | 'aggregation' | 'composition' | 'generalization' | 'realization' | 'dependency';
    /** End role and multiplicity belong to that drawn endpoint. Omission is unspecified. */
    source?: { role?: string; multiplicity?: string; navigable?: true };
    target?: { role?: string; multiplicity?: string; navigable?: true };
}

export type DiagramUmlData = DiagramUmlClassifier | DiagramUmlRelationship;
