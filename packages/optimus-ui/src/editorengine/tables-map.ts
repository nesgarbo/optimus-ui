import type { Attrs, Node } from './model';

/**
 * A rectangle of cells, in grid coordinates: `left` and `top` are inclusive, `right` and `bottom`
 * exclusive.
 *
 * @group Interface
 */
export interface Rect {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

/**
 * A structural defect found while building a table map. They are what `fixTables` repairs.
 *
 * @group Interface
 */
export type TableProblem =
    | { type: 'collision'; row: number; pos: number; n: number }
    | { type: 'missing'; row: number; n: number }
    | { type: 'overlong_rowspan'; pos: number; n: number }
    | { type: 'colwidth mismatch'; pos: number; colwidth: number[] }
    | { type: 'zero_sized' };

const cache = new WeakMap<Node, TableMap>();

/**
 * Describes the structure of a table: for every grid slot, the offset of the cell that covers it.
 * Cells with a colspan or rowspan appear in several slots. Maps are cached per table node, which is
 * why the offsets are relative to the start of the table's content rather than to the document.
 *
 * @group Interface
 */
export class TableMap {
    constructor(
        /**
         * The number of columns.
         */
        readonly width: number,
        /**
         * The number of rows.
         */
        readonly height: number,
        /**
         * `width * height` offsets, row by row, of the cell covering each slot.
         */
        readonly map: readonly number[],
        /**
         * Defects of the table, or null when it is well formed.
         */
        public problems: TableProblem[] | null
    ) {}

    /**
     * The rectangle a cell covers, given its offset.
     */
    findCell(pos: number): Rect {
        for (let i = 0; i < this.map.length; i++) {
            const curPos = this.map[i];

            if (curPos !== pos) continue;

            const left = i % this.width;
            const top = (i / this.width) | 0;
            let right = left + 1;
            let bottom = top + 1;

            for (let j = 1; right < this.width && this.map[i + j] === curPos; j++) right++;

            for (let j = 1; bottom < this.height && this.map[i + this.width * j] === curPos; j++) bottom++;

            return { left, top, right, bottom };
        }

        throw new RangeError(`No cell with offset ${pos} found`);
    }

    /**
     * The column a cell starts in.
     */
    colCount(pos: number): number {
        for (let i = 0; i < this.map.length; i++) if (this.map[i] === pos) return i % this.width;

        throw new RangeError(`No cell with offset ${pos} found`);
    }

    /**
     * The offset of the cell next to the given one along an axis, or null at the edge.
     */
    nextCell(pos: number, axis: 'horiz' | 'vert', dir: number): number | null {
        const { left, right, top, bottom } = this.findCell(pos);

        if (axis === 'horiz') {
            if (dir < 0 ? left === 0 : right === this.width) return null;

            return this.map[top * this.width + (dir < 0 ? left - 1 : right)];
        }

        if (dir < 0 ? top === 0 : bottom === this.height) return null;

        return this.map[left + this.width * (dir < 0 ? top - 1 : bottom)];
    }

    /**
     * The smallest rectangle that covers both cells.
     */
    rectBetween(a: number, b: number): Rect {
        const { left: leftA, right: rightA, top: topA, bottom: bottomA } = this.findCell(a);
        const { left: leftB, right: rightB, top: topB, bottom: bottomB } = this.findCell(b);

        return {
            left: Math.min(leftA, leftB),
            top: Math.min(topA, topB),
            right: Math.max(rightA, rightB),
            bottom: Math.max(bottomA, bottomB)
        };
    }

    /**
     * The offsets of the cells that start inside a rectangle - a cell that sticks out to the left
     * or the top is not counted.
     */
    cellsInRect(rect: Rect): number[] {
        const result: number[] = [];
        const seen = new Set<number>();

        for (let row = rect.top; row < rect.bottom; row++) {
            for (let col = rect.left; col < rect.right; col++) {
                const index = row * this.width + col;
                const pos = this.map[index];

                if (seen.has(pos)) continue;

                seen.add(pos);

                if ((col === rect.left && col && this.map[index - 1] === pos) || (row === rect.top && row && this.map[index - this.width] === pos)) continue;

                result.push(pos);
            }
        }

        return result;
    }

    /**
     * The offset where a cell at the given grid slot starts - or, when the row has no cell there,
     * where one would be inserted.
     */
    positionAt(row: number, col: number, table: Node): number {
        for (let i = 0, rowStart = 0; ; i++) {
            const rowEnd = rowStart + table.child(i).nodeSize;

            if (i === row) {
                let index = col + row * this.width;
                const rowEndIndex = (row + 1) * this.width;

                /* Skip the slots that belong to a cell hanging down from a previous row. */
                while (index < rowEndIndex && this.map[index] < rowStart) index++;

                return index === rowEndIndex ? rowEnd - 1 : this.map[index];
            }

            rowStart = rowEnd;
        }
    }

    /**
     * The (cached) map of a table node.
     */
    static get(table: Node): TableMap {
        let map = cache.get(table);

        if (!map) {
            map = computeMap(table);
            cache.set(table, map);
        }

        return map;
    }
}

function computeMap(table: Node): TableMap {
    if (table.type.spec['tableRole'] !== 'table') throw new RangeError('Not a table node: ' + table.type.name);

    const width = findWidth(table);
    const height = table.childCount;
    const map: number[] = [];
    let mapPos = 0;
    let problems: TableProblem[] | null = null;
    const colWidths: number[] = [];

    for (let i = 0, e = width * height; i < e; i++) map[i] = 0;

    for (let row = 0, pos = 0; row < height; row++) {
        const rowNode = table.child(row);

        pos++;

        for (let i = 0; ; i++) {
            while (mapPos < map.length && map[mapPos] !== 0) mapPos++;

            if (i === rowNode.childCount) break;

            const cellNode = rowNode.child(i);
            const { colspan, rowspan, colwidth } = cellNode.attrs;

            for (let h = 0; h < rowspan; h++) {
                if (h + row >= height) {
                    (problems ||= []).push({ type: 'overlong_rowspan', pos, n: rowspan - h });

                    break;
                }

                const start = mapPos + h * width;

                for (let w = 0; w < colspan; w++) {
                    if (map[start + w] === 0) map[start + w] = pos;
                    else (problems ||= []).push({ type: 'collision', row, pos, n: colspan - w });

                    const colW = colwidth && colwidth[w];

                    if (colW) {
                        const widthIndex = ((start + w) % width) * 2;
                        const prev = colWidths[widthIndex];

                        if (prev == null || (prev !== colW && colWidths[widthIndex + 1] === 1)) {
                            colWidths[widthIndex] = colW;
                            colWidths[widthIndex + 1] = 1;
                        } else if (prev === colW) {
                            colWidths[widthIndex + 1]++;
                        }
                    }
                }
            }

            mapPos += colspan;
            pos += cellNode.nodeSize;
        }

        const expectedPos = (row + 1) * width;
        let missing = 0;

        while (mapPos < expectedPos) if (map[mapPos++] === 0) missing++;

        if (missing) (problems ||= []).push({ type: 'missing', row, n: missing });

        pos++;
    }

    if (width === 0 || height === 0) (problems ||= []).push({ type: 'zero_sized' });

    const tableMap = new TableMap(width, height, map, problems);
    let badWidths = false;

    for (let i = 0; !badWidths && i < colWidths.length; i += 2) if (colWidths[i] != null && colWidths[i + 1] < height) badWidths = true;

    if (badWidths) findBadColWidths(tableMap, colWidths, table);

    return tableMap;
}

function findWidth(table: Node): number {
    let width = -1;
    let hasRowSpan = false;

    for (let row = 0; row < table.childCount; row++) {
        const rowNode = table.child(row);
        let rowWidth = 0;

        if (hasRowSpan) {
            for (let j = 0; j < row; j++) {
                const prevRow = table.child(j);

                for (let i = 0; i < prevRow.childCount; i++) {
                    const cell = prevRow.child(i);

                    if (j + cell.attrs['rowspan'] > row) rowWidth += cell.attrs['colspan'];
                }
            }
        }

        for (let i = 0; i < rowNode.childCount; i++) {
            const cell = rowNode.child(i);

            rowWidth += cell.attrs['colspan'];

            if (cell.attrs['rowspan'] > 1) hasRowSpan = true;
        }

        if (width === -1) width = rowWidth;
        else if (width !== rowWidth) width = Math.max(width, rowWidth);
    }

    return width;
}

/**
 * Finds cells whose `colwidth` disagrees with what the other cells of their column say, so that
 * `fixTables` can bring them in line.
 */
function findBadColWidths(map: TableMap, colWidths: number[], table: Node): void {
    if (!map.problems) map.problems = [];

    const seen = new Set<number>();

    for (let i = 0; i < map.map.length; i++) {
        const pos = map.map[i];

        if (seen.has(pos)) continue;

        seen.add(pos);

        const node = table.nodeAt(pos);

        if (!node) throw new RangeError(`No cell with offset ${pos} found`);

        let updated: number[] | null = null;
        const attrs = node.attrs;

        for (let j = 0; j < attrs['colspan']; j++) {
            const colWidth = colWidths[((i + j) % map.width) * 2];

            if (colWidth != null && (!attrs['colwidth'] || attrs['colwidth'][j] !== colWidth)) (updated ||= freshColWidth(attrs))[j] = colWidth;
        }

        if (updated) map.problems.unshift({ type: 'colwidth mismatch', pos, colwidth: updated });
    }
}

function freshColWidth(attrs: Attrs): number[] {
    if (attrs['colwidth']) return attrs['colwidth'].slice();

    const result: number[] = [];

    for (let i = 0; i < attrs['colspan']; i++) result.push(0);

    return result;
}
