/**
 * Compartment layout: the header and text rows of a node that has `compartments`, as node-local rows, separators and row port anchors.
 *
 * @module diagram/core/compartments
 */
import type { DiagramCompartment, DiagramPoint, DiagramReadonly, DiagramSceneCompartmentRow, DiagramSceneCompartments } from '@openng/optimus-ui/types/diagram';

/** Horizontal inset of the left-aligned rows. */
const INSET = 10;
const EMPHASIS_SIZE = 14;
const TITLE_SIZE = 11;
const ROW_SIZE = 12;
/** Average glyph width as a fraction of the font size, used to decide where a row has to be shortened. */
const GLYPH = 0.58;

/** The text of a row cut to what fits in `width`, ending with an ellipsis when it was shortened. */
export function fitCompartmentText(text: string, width: number, fontSize: number, bold = false): string {
    const advance = fontSize * GLYPH * (bold ? 1.08 : 1);
    const capacity = Math.max(1, Math.floor(width / advance));

    if (text.length <= capacity) return text;

    return capacity <= 1 ? '…' : text.slice(0, capacity - 1).trimEnd() + '…';
}

/**
 * Lays the rows out in a node of `width` by `height`: every text line (the subtitle and title of a compartment, then its rows unless it is
 * collapsed) gets the same height, so the rows fill the node. A separator sits between two compartments. A row that names ports anchors them
 * at its vertical center on the left and right edges.
 */
export function layoutDiagramCompartments(compartments: readonly DiagramReadonly<DiagramCompartment>[], width: number, height: number): DiagramSceneCompartments {
    const lines: { compartment: DiagramReadonly<DiagramCompartment>; kind: 'subtitle' | 'title' | 'row'; id: string; text: string; row?: DiagramReadonly<DiagramCompartment>['rows'][number] }[] = [];
    const startsAt: number[] = [];
    const hidden: { portId: string; line: number; side: 'left' | 'right' }[] = [];

    for (const compartment of compartments) {
        startsAt.push(lines.length);

        if (compartment.subtitle) lines.push({ compartment, kind: 'subtitle', id: compartment.id + ':subtitle', text: compartment.subtitle });

        if (compartment.title) lines.push({ compartment, kind: 'title', id: compartment.id, text: compartment.title });

        if (compartment.collapsed) {
            // A collapsed compartment keeps its row ports: they anchor at its title line, so connectors stay attached.
            const line = Math.max(0, lines.length - 1);

            for (const row of compartment.rows) {
                if (row.leftPortId) hidden.push({ portId: row.leftPortId, line, side: 'left' });

                if (row.rightPortId) hidden.push({ portId: row.rightPortId, line, side: 'right' });
            }
        } else for (const row of compartment.rows) lines.push({ compartment, kind: 'row', id: row.id, text: row.text, row });
    }

    const rows: DiagramSceneCompartmentRow[] = [];
    const anchors: { portId: string; position: DiagramPoint }[] = [];
    const lineHeight = lines.length ? height / lines.length : height;

    lines.forEach((line, index) => {
        const top = index * lineHeight;
        const emphasized = line.compartment.emphasis === true && line.kind === 'title';
        const centered = line.kind !== 'row';
        const fontSize = emphasized ? EMPHASIS_SIZE : line.kind === 'row' ? ROW_SIZE : TITLE_SIZE;
        const bold = emphasized || line.row?.bold === true;
        const area = { x: centered ? INSET / 2 : INSET, y: top, width: Math.max(0, width - (centered ? INSET : INSET * 2)), height: lineHeight };

        rows.push({
            id: line.id,
            compartmentId: line.compartment.id,
            text: fitCompartmentText(line.text, area.width, fontSize, bold),
            fullText: line.text,
            bounds: area,
            baseline: { x: centered ? width / 2 : area.x, y: top + lineHeight / 2 + fontSize * 0.35 },
            fontSize,
            align: centered ? 'center' : 'start',
            bold,
            italic: line.kind === 'subtitle' || line.row?.italic === true,
            underline: line.row?.underline === true
        });

        if (line.row?.leftPortId) anchors.push({ portId: line.row.leftPortId, position: { x: 0, y: top + lineHeight / 2 } });

        if (line.row?.rightPortId) anchors.push({ portId: line.row.rightPortId, position: { x: width, y: top + lineHeight / 2 } });
    });

    for (const h of hidden) anchors.push({ portId: h.portId, position: { x: h.side === 'left' ? 0 : width, y: h.line * lineHeight + lineHeight / 2 } });

    const separators = [...new Set(startsAt.slice(1).map((start) => start * lineHeight))].filter((y) => y > 0 && y < height);

    return { rows, separators, anchors };
}
