import type { Node } from './model';
import { PluginKey } from './state';
import type { EditorState, Transaction } from './state';
import { TableMap } from './tables-map';
import { tableNodeTypes } from './tables-schema';
import { removeColSpan, removeNodes, roleOf } from './tables-util';

/**
 * Marks the transactions `fixTables` produces: `{ fixTables: true }` under this key.
 *
 * @group Interface
 */
export const fixTablesKey = new PluginKey('fix-tables');

/**
 * Calls a function for the nodes of a document that changed compared to an older one, so work
 * that has to look at every table does not repeat itself on every transaction.
 *
 * @group Function
 */
export function changedDescendants(old: Node, cur: Node, offset: number, f: (node: Node, pos: number) => void): void {
    const oldSize = old.childCount;
    const curSize = cur.childCount;

    outer: for (let i = 0, j = 0; i < curSize; i++) {
        const child = cur.child(i);

        for (let scan = j, e = Math.min(oldSize, i + 3); scan < e; scan++) {
            if (old.child(scan) === child) {
                j = scan + 1;
                offset += child.nodeSize;

                continue outer;
            }
        }

        f(child, offset);

        if (j < oldSize && old.child(j).sameMarkup(child)) changedDescendants(old.child(j), child, offset + 1, f);
        else child.nodesBetween(0, child.content.size, f, offset + 1);

        offset += child.nodeSize;
    }
}

/**
 * Looks at every table of the state's document and returns a transaction that repairs the ones
 * that are malformed - short rows, overlapping cells, colspans that stick out, inconsistent column
 * widths - or undefined. With the state before a change, only the tables that changed are
 * inspected.
 *
 * @group Function
 */
export function fixTables(state: EditorState, oldState?: EditorState): Transaction | undefined {
    let tr: Transaction | undefined;
    const check = (node: Node, pos: number): void => {
        if (roleOf(node) === 'table') tr = fixTable(state, node, pos, tr);
    };

    if (!oldState) state.doc.descendants(check);
    else if (oldState.doc !== state.doc) changedDescendants(oldState.doc, state.doc, 0, check);

    return tr;
}

function fixTable(state: EditorState, table: Node, tablePos: number, tr: Transaction | undefined): Transaction | undefined {
    const map = TableMap.get(table);

    if (!map.problems) return tr;

    if (!tr) tr = state.tr;

    /* How many cells each row is short of once the other repairs are made. */
    const mustAdd: number[] = [];

    for (let i = 0; i < map.height; i++) mustAdd.push(0);

    for (const prob of map.problems) {
        if (prob.type === 'collision') {
            const cell = table.nodeAt(prob.pos);

            if (!cell) continue;

            const attrs = cell.attrs;

            for (let j = 0; j < attrs['rowspan']; j++) mustAdd[prob.row + j] += prob.n;

            tr.setNodeMarkup(tr.mapping.map(tablePos + 1 + prob.pos), null, removeColSpan(attrs, attrs['colspan'] - prob.n, prob.n));
        } else if (prob.type === 'missing') {
            mustAdd[prob.row] += prob.n;
        } else if (prob.type === 'overlong_rowspan') {
            const cell = table.nodeAt(prob.pos);

            if (!cell) continue;

            tr.setNodeMarkup(tr.mapping.map(tablePos + 1 + prob.pos), null, { ...cell.attrs, rowspan: cell.attrs['rowspan'] - prob.n });
        } else if (prob.type === 'colwidth mismatch') {
            const cell = table.nodeAt(prob.pos);

            if (!cell) continue;

            tr.setNodeMarkup(tr.mapping.map(tablePos + 1 + prob.pos), null, { ...cell.attrs, colwidth: prob.colwidth });
        } else if (prob.type === 'zero_sized') {
            const pos = tr.mapping.map(tablePos);

            removeNodes(tr, pos, pos + table.nodeSize);
        }
    }

    let first: number | undefined;
    let last: number | undefined;

    for (let i = 0; i < mustAdd.length; i++) {
        if (mustAdd[i]) {
            if (first == null) first = i;

            last = i;
        }
    }

    for (let i = 0, pos = tablePos + 1; i < map.height; i++) {
        const row = table.child(i);
        const end = pos + row.nodeSize;
        const add = mustAdd[i];

        if (add > 0) {
            const role = (row.firstChild && roleOf(row.firstChild)) || 'cell';
            const type = tableNodeTypes(state.schema)[role as 'cell' | 'header_cell'];
            const nodes: Node[] = [];

            for (let j = 0; j < add; j++) {
                const node = type.createAndFill();

                if (node) nodes.push(node);
            }

            const side = (i === 0 || first === i - 1) && last === i ? pos + 1 : end - 1;

            tr.insert(tr.mapping.map(side), nodes);
        }

        pos = end;
    }

    return tr.setMeta(fixTablesKey, { fixTables: true });
}
