/**
 * Label placement: turns a saved label into a positioned text box on its owner, with measured or estimated metrics.
 *
 * @module diagram/core/scene-label
 */
import type { DiagramLabelRecord, DiagramPoint, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import type { DiagramLabelMetrics, DiagramMatrix, DiagramPath, DiagramSceneLabel } from '@openng/optimus-ui/types/diagram';
import { applyMatrixToVector, identityMatrix, multiplyMatrix, rotateMatrix, transformBounds } from './geometry';
import { diagramPathPointAt } from './routing-path';

export const DEFAULT_LABEL_FONT_SIZE = 16;

/** Average glyph advance as a fraction of the font size, for text that was never measured. */
const ESTIMATED_ADVANCE = 0.56;

export interface DiagramEstimatedMetrics extends DiagramLabelMetrics {
    lineHeight: number;
}

/**
 * Portable text metrics for a label that has not been measured by a browser. Lines come from newlines; nothing wraps.
 */
export function estimateLabelMetrics(text: string, fontSize: number = DEFAULT_LABEL_FONT_SIZE, weight = 400): DiagramEstimatedMetrics {
    const lines = text.split('\n');
    const advance = fontSize * ESTIMATED_ADVANCE * (weight >= 600 ? 1.07 : 1);
    const lineHeight = fontSize * 1.25;
    const width = Math.max(...lines.map((l) => [...l].length)) * advance;
    return { width, height: lines.length * lineHeight, baseline: (lineHeight - fontSize) / 2 + fontSize * 0.8, lineHeight };
}

function metricsFor(label: DiagramReadonly<DiagramLabelRecord>, measured?: DiagramLabelMetrics): { metrics: DiagramEstimatedMetrics; measured: boolean; fontSize: number } {
    const fontSize = label.font?.size && label.font.size > 0 ? label.font.size : DEFAULT_LABEL_FONT_SIZE;
    if (measured && measured.width >= 0 && measured.height >= 0) {
        const lines = label.text.split('\n').length;
        return { metrics: { width: measured.width, height: measured.height, baseline: measured.baseline, lineHeight: lines ? measured.height / lines : fontSize * 1.25 }, measured: true, fontSize };
    }
    return { metrics: estimateLabelMetrics(label.text, fontSize, label.font?.weight), measured: false, fontSize };
}

function box(anchor: DiagramPoint, align: 'start' | 'center' | 'end', vertical: 'baseline' | 'top' | 'middle' | 'bottom', m: DiagramEstimatedMetrics) {
    const x = align === 'center' ? anchor.x - m.width / 2 : align === 'end' ? anchor.x - m.width : anchor.x;
    const y = vertical === 'top' ? anchor.y : vertical === 'middle' ? anchor.y - m.height / 2 : vertical === 'bottom' ? anchor.y - m.height : anchor.y - m.baseline;
    return { x, y, width: m.width, height: m.height };
}

function finish(
    label: DiagramReadonly<DiagramLabelRecord>,
    anchor: DiagramPoint,
    ownerMatrix: DiagramMatrix,
    rotation: number,
    align: 'start' | 'center' | 'end',
    vertical: 'baseline' | 'top' | 'middle' | 'bottom',
    info: ReturnType<typeof metricsFor>,
    defaultStacking: 'owner' | 'layer'
): DiagramSceneLabel {
    const localBounds = box(anchor, align, vertical, info.metrics);
    const transform = rotation % 360 === 0 ? ownerMatrix : multiplyMatrix(ownerMatrix, rotateMatrix(rotation, anchor));
    const out: DiagramSceneLabel = {
        id: label.id,
        text: label.text,
        position: anchor,
        transform,
        localBounds,
        worldBounds: transformBounds(transform, localBounds),
        measured: info.measured,
        baseline: info.metrics.baseline,
        lineHeight: info.metrics.lineHeight,
        align,
        fontSize: info.fontSize
    };
    if ((label.stacking ?? defaultStacking) === 'layer') out.overlay = true;
    if (label.font?.color) out.color = label.font.color;
    if (label.font?.family) out.fontFamily = label.font.family;
    if (label.font?.weight) out.fontWeight = label.font.weight;
    return out;
}

/**
 * Place a node label. The anchor is node-local; `centered-inside` ignores it and centers the text in the body, clipped to
 * the body (reported as `contentBounds`).
 *
 * @param owner The node's effective size and its local-to-world matrix.
 */
export function placeNodeLabel(label: DiagramReadonly<DiagramLabelRecord>, owner: { width: number; height: number; transform: DiagramMatrix }, measured?: DiagramLabelMetrics): DiagramSceneLabel {
    const info = metricsFor(label, measured);
    if (label.layout === 'centered-inside') {
        const anchor = { x: owner.width / 2, y: owner.height / 2 };
        const out = finish(label, anchor, owner.transform, label.rotation ?? 0, 'center', 'middle', info, 'owner');
        out.layout = 'centered-inside';
        out.contentBounds = { x: 0, y: 0, width: owner.width, height: owner.height };
        out.contentAlign = 'center';
        return out;
    }
    return finish(label, { x: label.position.x, y: label.position.y }, owner.transform, label.rotation ?? 0, label.align ?? 'start', label.verticalAlign ?? 'baseline', info, 'owner');
}

/**
 * Place a connector label in world space. With `path`, the anchor follows the route by arc length and is displaced along
 * its normal and tangent; the label's `position` then adds a displacement in the connector's coordinate space.
 *
 * @param parentMatrix Maps the connector's coordinate space to the world (identity without a parent).
 */
export function placeConnectorLabel(label: DiagramReadonly<DiagramLabelRecord>, route: Pick<DiagramPath, 'segments'>, parentMatrix: DiagramMatrix | null, measured?: DiagramLabelMetrics): DiagramSceneLabel {
    const info = metricsFor(label, measured);
    const pm = parentMatrix ?? identityMatrix();
    let anchor: DiagramPoint;
    let rotation = label.rotation ?? 0;
    if (label.path) {
        const { point, tangent } = diagramPathPointAt(route, label.path.fraction);
        const normal = { x: -tangent.y, y: tangent.x };
        const shift = applyMatrixToVector(pm, label.position);
        const offset = label.path.offset ?? 0;
        const along = label.path.tangentOffset ?? 0;
        anchor = { x: point.x + normal.x * offset + tangent.x * along + shift.x, y: point.y + normal.y * offset + tangent.y * along + shift.y };
        const mode = label.path.rotate ?? 'none';
        if (mode !== 'none') {
            let angle = (Math.atan2(tangent.y, tangent.x) * 180) / Math.PI;
            // Upright keeps reversed text readable by flipping it half a turn.
            if (mode === 'upright' && (angle > 90 || angle <= -90)) angle += angle > 0 ? -180 : 180;
            rotation += angle;
        }
    } else {
        anchor = { x: pm.a * label.position.x + pm.c * label.position.y + pm.e, y: pm.b * label.position.x + pm.d * label.position.y + pm.f };
    }
    return finish(label, anchor, identityMatrix(), rotation, label.align ?? 'start', label.verticalAlign ?? 'baseline', info, 'layer');
}
