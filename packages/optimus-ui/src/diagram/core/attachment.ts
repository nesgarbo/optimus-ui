/**
 * Border attachment geometry: a node attached to a host sits with its center on the host's border at a normalized offset along one side.
 * The host owns the position, so the scene derives it from the host's current size instead of from the saved bounds.
 *
 * @module diagram/core/attachment
 */
import type { DiagramBounds } from '@openng/optimus-ui/types/diagram';

export type DiagramAttachmentSide = 'top' | 'right' | 'bottom' | 'left';

/** The bounds, in the host's local space, of a node of `size` attached to a host of `host` size. */
export function diagramAttachmentBounds(host: { width: number; height: number }, side: DiagramAttachmentSide, offset: number, size: { width: number; height: number }): DiagramBounds {
    const o = Math.min(1, Math.max(0, offset));
    const along = side === 'top' || side === 'bottom' ? o * host.width : o * host.height;

    switch (side) {
        case 'top':
            return { x: along - size.width / 2, y: -size.height / 2, width: size.width, height: size.height };

        case 'bottom':
            return { x: along - size.width / 2, y: host.height - size.height / 2, width: size.width, height: size.height };

        case 'left':
            return { x: -size.width / 2, y: along - size.height / 2, width: size.width, height: size.height };

        default:
            return { x: host.width - size.width / 2, y: along - size.height / 2, width: size.width, height: size.height };
    }
}
