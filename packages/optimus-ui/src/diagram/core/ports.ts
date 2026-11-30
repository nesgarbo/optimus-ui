/**
 * Port resolution: where a port sits on a node (fixed or proportional, with measured overrides) and which side a
 * connector should leave it through.
 *
 * @module diagram/core/ports
 */
import type { DiagramPoint, DiagramPortRecord } from '@openng/optimus-ui/types/diagram';
import type { DiagramMatrix, DiagramRouteSide, DiagramScenePort } from '@openng/optimus-ui/types/diagram';
import { applyMatrix, applyMatrixToVector } from './geometry';
import { oppositeSide, sideOfVector, sideVector } from './routing-path';

/**
 * The configured node-local position of a port. `fixed` ports (the default) keep their local point; `dynamic` ones are
 * fractions of the node's effective width and height.
 */
export function portLayoutPosition(port: Pick<DiagramPortRecord, 'position' | 'mode'>, width: number, height: number): DiagramPoint {
    return port.mode === 'dynamic' ? { x: port.position.x * width, y: port.position.y * height } : { x: port.position.x, y: port.position.y };
}

/**
 * Resolve the ports of a node into scene ports.
 *
 * @param measured Node-local anchors measured from the rendered content; they replace the configured position of the
 * ports they name, in either mode.
 * @param matrix Node-local to world.
 */
export function resolveDiagramPorts(ports: readonly Pick<DiagramPortRecord, 'id' | 'position' | 'mode'>[], width: number, height: number, matrix: DiagramMatrix, measured?: ReadonlyMap<string, DiagramPoint>): DiagramScenePort[] {
    return ports.map((port) => {
        const layoutPosition = portLayoutPosition(port, width, height);
        const local = measured?.get(port.id) ?? layoutPosition;
        return { id: port.id, layoutPosition, position: applyMatrix(matrix, local) };
    });
}

/** The node edge a node-local point is closest to. A tie prefers right, left, bottom, then top. */
export function detectPortSide(local: DiagramPoint, width: number, height: number): DiagramRouteSide {
    const candidates: [DiagramRouteSide, number][] = [
        ['right', width - local.x],
        ['left', local.x],
        ['bottom', height - local.y],
        ['top', local.y]
    ];
    let best = candidates[0];
    for (const c of candidates) if (c[1] < best[1] - 1e-9) best = c;
    return best[0];
}

/** Rotate a node-local side into the world, through the node's matrix, to the nearest world cardinal side. */
export function worldPortSide(localSide: DiagramRouteSide, matrix: DiagramMatrix): DiagramRouteSide {
    return sideOfVector(applyMatrixToVector(matrix, sideVector(localSide)));
}

/**
 * The world side a route leaves a port through: the preference from `portSides` when there is one, otherwise the node edge
 * nearest to the port, rotated with the node.
 */
export function resolveDiagramPortSide(
    port: Pick<DiagramScenePort, 'id' | 'layoutPosition'>,
    local: DiagramPoint,
    width: number,
    height: number,
    matrix: DiagramMatrix,
    portSides?: ReadonlyMap<string, DiagramRouteSide>,
    nodeId?: string
): DiagramRouteSide {
    const preferred = (nodeId ? portSides?.get(nodeId + ':' + port.id) : undefined) ?? portSides?.get(port.id);
    return worldPortSide(preferred ?? detectPortSide(local, width, height), matrix);
}

/** The side a body endpoint docks on: the one facing the other end of the connector, in world axes. */
export function bodyDockSide(center: DiagramPoint, toward: DiagramPoint): DiagramRouteSide {
    return sideOfVector({ x: toward.x - center.x, y: toward.y - center.y });
}

/** Whether a port with `direction` can be the source (`out`) or target (`in`) of a connection. Omitted means both. */
export function portAllows(port: Pick<DiagramPortRecord, 'direction'>, role: 'source' | 'target'): boolean {
    const direction = port.direction ?? 'both';
    if (direction === 'both') return true;
    return role === 'source' ? direction === 'out' || direction === 'output' : direction === 'in' || direction === 'input';
}

export { oppositeSide };
