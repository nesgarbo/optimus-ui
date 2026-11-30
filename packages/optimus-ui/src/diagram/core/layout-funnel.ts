/**
 * Pure funnel geometry: linear width scaling with a positive label floor, not an area-proportional conversion. The helper builds saved
 * trapezoid descriptors; placing the resulting nodes is a separate step of the specialized provider.
 */
import type { DiagramBounds, DiagramFunnelGeometryResult, DiagramFunnelOptions, DiagramFunnelStage, DiagramPoint } from '@openng/optimus-ui/types/diagram';

const MAX_STAGES = 200;
const MAX_SIZE = 10000;

const failure = (message: string): DiagramFunnelGeometryResult => ({ ok: false, message });
const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= MAX_SIZE;

export function createDiagramFunnelGeometry(options: DiagramFunnelOptions): DiagramFunnelGeometryResult {
    const { stages, maxWidth, minWidth, stageHeight } = options;
    const gap = options.gap ?? 24;
    const padding = options.padding ?? 8;
    const direction = options.direction ?? 'down';

    if (!Array.isArray(stages) || stages.length < 1 || stages.length > MAX_STAGES) return failure(`A funnel needs 1 to ${MAX_STAGES} stages.`);

    if (!positive(maxWidth) || !positive(minWidth) || !positive(stageHeight)) return failure(`maxWidth, minWidth and stageHeight must be positive numbers up to ${MAX_SIZE}.`);

    if (maxWidth < minWidth) return failure('maxWidth must be at least minWidth.');

    if (typeof gap !== 'number' || !Number.isFinite(gap) || gap < 0 || gap > MAX_SIZE) return failure(`gap must be from 0 to ${MAX_SIZE}.`);

    if (typeof padding !== 'number' || !Number.isFinite(padding) || padding < 0 || 2 * padding >= minWidth || 2 * padding >= stageHeight) return failure('padding must be nonnegative and leave a positive interior in minWidth and stageHeight.');

    if (direction !== 'down' && direction !== 'up' && direction !== 'right' && direction !== 'left') return failure('direction must be down, up, right or left.');

    const seen = new Set<string>();

    for (let i = 0; i < stages.length; i++) {
        const s = stages[i];

        if (typeof s.id !== 'string' || !s.id || seen.has(s.id)) return failure('Stage IDs must be unique non-empty strings.');

        seen.add(s.id);

        if (typeof s.value !== 'number' || !Number.isFinite(s.value) || s.value < 0) return failure('Stage values must be finite and nonnegative.');

        if (i > 0 && s.value > stages[i - 1].value) return failure('Stage values must not increase.');
    }

    if (!(stages[0].value > 0)) return failure('The first stage value must be positive.');

    const first = stages[0].value;
    const top = stages.map((s) => minWidth + ((maxWidth - minWidth) * s.value) / first);
    const horizontal = direction === 'right' || direction === 'left';
    const reversed = direction === 'up' || direction === 'left';
    const out: DiagramFunnelStage[] = [];

    stages.forEach((s, i) => {
        const wide = top[i];
        const narrow = i + 1 < stages.length ? top[i + 1] : minWidth;
        const mid = wide / 2;
        // Polygon in the "down" frame: wide edge first.
        let poly: DiagramPoint[] = [
            { x: 0, y: 0 },
            { x: wide, y: 0 },
            { x: mid + narrow / 2, y: stageHeight },
            { x: mid - narrow / 2, y: stageHeight }
        ];
        let label: DiagramBounds = { x: mid - narrow / 2 + padding, y: padding, width: narrow - 2 * padding, height: stageHeight - 2 * padding };
        let entry: DiagramPoint = { x: mid, y: 0 };
        let exit: DiagramPoint = { x: mid, y: stageHeight };
        let width = wide;
        let height = stageHeight;
        const flipMain = (p: DiagramPoint): DiagramPoint => ({ x: p.x, y: stageHeight - p.y });

        if (reversed && !horizontal) {
            poly = poly.map(flipMain);
            label = { ...label, y: stageHeight - label.y - label.height };
            [entry, exit] = [flipMain(entry), flipMain(exit)];
        }

        if (horizontal) {
            const swap = (p: DiagramPoint): DiagramPoint => (reversed ? { x: stageHeight - p.y, y: p.x } : { x: p.y, y: p.x });

            poly = poly.map(swap);
            label = reversed ? { x: stageHeight - label.y - label.height, y: label.x, width: label.height, height: label.width } : { x: label.y, y: label.x, width: label.height, height: label.width };
            [entry, exit] = [swap(entry), swap(exit)];
            [width, height] = [stageHeight, wide];
        }

        // Page-independent placement: stages stacked along the main axis, centred across the widest stage.
        const pitch = (horizontal ? stageHeight : stageHeight) + gap;
        const index = reversed ? stages.length - 1 - i : i;
        const bounds: DiagramBounds = horizontal ? { x: index * pitch, y: (maxWidth - height) / 2, width, height } : { x: (maxWidth - width) / 2, y: index * pitch, width, height };

        out.push({ id: s.id, value: s.value, bounds, polygon: poly, labelBounds: label, entry, exit });
    });

    return { ok: true, stages: out };
}
