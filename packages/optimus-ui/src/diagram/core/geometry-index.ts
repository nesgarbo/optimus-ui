/**
 * The geometry index of a page: a thin, ordered front to the incremental scene cache. It reports which entities each update touched and
 * whether the paint order moved, so a host can redraw only what changed.
 *
 * @module diagram/core/geometry-index
 */
import type { DiagramDiagnostic, DiagramGeometryError, DiagramGeometryIndex, DiagramGeometryInvalidation, DiagramSceneCache } from '@openng/optimus-ui/types/diagram';

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

/** Wraps an invalid geometry diagnostic as an error. */
export function createDiagramGeometryError(diagnostic: DiagramDiagnostic): DiagramGeometryError {
    const error = new Error(diagnostic.message) as DiagramGeometryError;

    error.name = 'DiagramGeometryError';
    error.diagnostic = diagnostic;

    return error;
}

/** Creates a geometry index over a scene cache. The cache stays owned by the caller. */
export function createDiagramGeometryIndex(cache: DiagramSceneCache): DiagramGeometryIndex {
    const run = (touch: () => { nodeIds: readonly string[]; connectorIds: readonly string[] }): DiagramGeometryInvalidation => {
        const before = cache.orderedIds;
        const change = touch();

        return { nodeIds: [...change.nodeIds], connectorIds: [...change.connectorIds], orderChanged: !same(before, cache.orderedIds) };
    };

    return {
        invalidate: (ids) => run(() => cache.invalidate(ids)),
        invalidatePreview: (ids) => run(() => cache.invalidate(ids)),
        update(commits) {
            const before = cache.orderedIds;
            const nodes = new Set<string>();
            const connectors = new Set<string>();

            if (commits.length) {
                const touched = commits.flatMap((c) => c.patches.filter((p) => p.kind === 'record').map((p) => (p as { id: string }).id));
                const change = cache.update(commits[commits.length - 1].model as never, touched);

                for (const id of change.nodeIds) nodes.add(id);

                for (const id of change.connectorIds) connectors.add(id);
            }

            return { nodeIds: [...nodes], connectorIds: [...connectors], orderChanged: !same(before, cache.orderedIds) };
        }
    };
}
