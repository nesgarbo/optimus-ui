/**
 * The contracts of data binding: mapping business records into a diagram store and the application-owned loaders and writers that supply them.
 * Nothing here depends on Angular or the DOM. `DiagramDataAbortSignal` and `DiagramDataRequestContext` live with the store types.
 */
import type { DiagramConnectorRecord, DiagramJsonValue, DiagramNodeRecord, DiagramReadonly } from './diagram-model.types';
import type { DiagramDataRequestContext, DiagramTransactionResult } from './diagram-store.types';

/** Strings need not satisfy Diagram's ID grammar. Number and string identities are distinct. */
export type DiagramBusinessId = string | number;

/** A node template: everything but the identity and placement that the binding allocates. */
export type DiagramMappedNode = Omit<DiagramNodeRecord, 'id' | 'pageId' | 'layerId' | 'parentId'>;

/** A connector template: everything but the identity, placement and endpoints that the binding derives from the source. */
export type DiagramMappedConnector = Omit<DiagramConnectorRecord, 'id' | 'pageId' | 'layerId' | 'parentId' | 'source' | 'target'>;

/** A node field that the source owns completely on every refresh. */
export type DiagramDataNodeField = 'type' | 'bounds' | 'rotation' | 'ports' | 'labels' | 'container';

/** A connector field that the source owns completely on every refresh. */
export type DiagramDataEdgeField = 'type' | 'waypoints' | 'controls' | 'labels' | 'sourceDecorator' | 'targetDecorator';

export interface DiagramDataSource<N = unknown, E = unknown> {
    nodes: readonly N[];
    edges?: readonly E[];
}

export interface DiagramDataMappingContext {
    id: string;
    businessId: DiagramBusinessId;
    depth: number;
}

export interface DiagramDataMapping<N = unknown, E = unknown> {
    namespace: string;
    pageId: string;
    layerId: string;
    id: (row: DiagramReadonly<N>) => DiagramBusinessId;
    node: (row: DiagramReadonly<N>, context: DiagramDataMappingContext) => DiagramMappedNode;
    /** Choose either flat parent IDs or nested children. Hierarchy cycles are always invalid. */
    parentId?: (row: DiagramReadonly<N>) => DiagramBusinessId | null;
    children?: (row: DiagramReadonly<N>) => readonly DiagramReadonly<N>[];
    /** Containment writes parentId; connectors creates parent-to-child connections, not containers. */
    hierarchy?: 'containment' | 'connectors';
    edges?: {
        id: (row: DiagramReadonly<E>) => DiagramBusinessId;
        source: (row: DiagramReadonly<E>) => DiagramBusinessId;
        target: (row: DiagramReadonly<E>) => DiagramBusinessId;
        connector: (row: DiagramReadonly<E>, context: DiagramDataMappingContext) => DiagramMappedConnector;
    };
    /** These complete fields become source-authoritative. Default: creation-only, preserving user geometry. */
    nodeFields?: readonly DiagramDataNodeField[];
    edgeFields?: readonly DiagramDataEdgeField[];
}

export interface DiagramDataIdentity {
    namespace: string;
    kind: 'node' | 'edge' | 'hierarchy';
    businessId: DiagramBusinessId;
}

export interface DiagramDataMutation {
    /** Application idempotency key; duplicates share one request. */
    id: string;
    kind: 'create' | 'update' | 'remove';
    payload: DiagramJsonValue;
}

export interface DiagramDataState {
    status: 'idle' | 'loading' | 'mutating' | 'committed' | 'noop' | 'pending' | 'error' | 'cancelled' | 'stale' | 'disposed';
    requestId?: string;
    message?: string;
    /** Service acknowledgement is separate from controlled store acceptance. */
    remoteAcknowledged?: boolean;
    transaction?: DiagramTransactionResult;
}

export type DiagramDataLoader<N = unknown, E = unknown> = (context: DiagramDataRequestContext) => Promise<DiagramDataSource<N, E>>;

/** Resolving acknowledges the service operation and returns a complete authoritative binding snapshot. */
export type DiagramDataWriter<N = unknown, E = unknown> = (mutation: DiagramReadonly<DiagramDataMutation>, context: DiagramDataRequestContext) => Promise<DiagramDataSource<N, E>>;

/** One binding per namespace. Providers are application-owned; no fetch, credentials or echo writes. */
export interface DiagramDataController<N = unknown, E = unknown> {
    readonly state: DiagramDataState;
    subscribe(listener: (state: DiagramDataState) => void): () => void;
    /** The Diagram ID allocated for a business ID, or `undefined` before allocation. `kind` defaults to `node`. */
    recordId(businessId: DiagramBusinessId, kind?: 'node' | 'edge' | 'hierarchy'): string | undefined;
    cancel(): void;
    dispose(): void;
    /** Applies a complete authoritative snapshot of the namespace as one transaction. */
    refresh(source: DiagramDataSource<N, E>): DiagramDataState;
    load(loader: DiagramDataLoader<N, E>): Promise<DiagramDataState>;
    retryLoad(): Promise<DiagramDataState>;
    mutate(mutation: DiagramDataMutation, writer: DiagramDataWriter<N, E>): Promise<DiagramDataState>;
}
