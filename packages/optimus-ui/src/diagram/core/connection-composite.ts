/**
 * The composite insertion of the connection editor: a host that assembled the records of a paste or a duplicate itself submits
 * them as one atomic, permission-checked and undoable command.
 *
 * @module diagram/core/connection-composite
 */
import type { DiagramCommand, DiagramConnectorRecord, DiagramEditAvailability, DiagramNodeRecord, DiagramStoreDiagnostic } from '@openng/optimus-ui/types/diagram';
import type { EditPolicy } from './editor-policy';
import { AVAILABLE, combineAvailability, diag } from './session-support';

/** The shape of `{ kind: 'composite' }` in `DiagramConnectionCommand`. */
export interface CompositeInsertion {
    kind: 'composite';
    operation: 'paste' | 'duplicate';
    nodes: DiagramNodeRecord[];
    connectors: DiagramConnectorRecord[];
    selectedIds: string[];
}

export function isCompositeInsertion(command: unknown): command is CompositeInsertion {
    return (command as { kind?: unknown } | null)?.kind === 'composite';
}

/** Every layer a composite command writes to must accept an insertion. */
export function compositeAvailability(command: CompositeInsertion, policy: EditPolicy): DiagramEditAvailability {
    const layers = new Set([...(command.nodes ?? []).map((n) => n.layerId), ...(command.connectors ?? []).map((x) => x.layerId)]);

    return combineAvailability(AVAILABLE, ...[...layers].map((layerId) => policy.layer(layerId, 'insert')));
}

/** The store commands of a composite insertion, nodes first, and the IDs the session selects once it commits. */
export function planComposite(command: CompositeInsertion, pageId: string): { ok: true; commands: DiagramCommand[]; createdIds: string[] } | { ok: false; diagnostics: DiagramStoreDiagnostic[] } {
    const bad = (path: string, message: string) => ({ ok: false as const, diagnostics: [diag('invalid-command', path, message)] });

    if (command.operation !== 'paste' && command.operation !== 'duplicate') return bad('/operation', 'The operation must be paste or duplicate.');

    if (!Array.isArray(command.nodes) || !Array.isArray(command.connectors)) return bad('/nodes', 'A composite command lists its nodes and connectors.');

    if (command.nodes.some((n) => n.pageId !== pageId) || command.connectors.some((x) => x.pageId !== pageId)) return bad('/nodes', 'Every record must be on the session page.');

    const created = Array.isArray(command.selectedIds) && command.selectedIds.length ? [...command.selectedIds] : [...command.nodes.map((n) => n.id), ...command.connectors.map((x) => x.id)];

    return {
        ok: true,
        commands: [...command.nodes.map((record) => ({ kind: 'add' as const, collection: 'nodes' as const, record })), ...command.connectors.map((record) => ({ kind: 'add' as const, collection: 'connectors' as const, record }))],
        createdIds: created
    };
}
