import type { Attrs } from './model';
import type { AttributeSpec, NodeSpec, NodeType, Schema } from './schema';

/**
 * Declares an extra attribute of table cells, such as a background color: its default and how it
 * is read from and written to the DOM.
 *
 * @group Interface
 */
export interface CellAttributeSpec {
    default: any;
    getFromDOM?: (dom: HTMLElement) => any;
    setDOMAttr?: (value: any, attrs: Record<string, any>) => void;
    validate?: string | ((value: any) => void);
}

/**
 * What {@link tableNodes} is configured with.
 *
 * @group Interface
 */
export interface TableNodesOptions {
    /**
     * The group the table node goes in, such as `block`.
     */
    tableGroup?: string;
    /**
     * The content expression of a cell.
     */
    cellContent: string;
    /**
     * Extra attributes cells carry next to colspan, rowspan and colwidth.
     */
    cellAttributes?: Record<string, CellAttributeSpec>;
}

/**
 * The four table node types of a schema, by role.
 *
 * @group Interface
 */
export interface TableNodeTypes {
    table: NodeType;
    row: NodeType;
    cell: NodeType;
    header_cell: NodeType;
}

function getCellAttrs(dom: HTMLElement | string, extraAttrs: Record<string, CellAttributeSpec>): Attrs {
    if (typeof dom === 'string') return {};

    const widthAttr = dom.getAttribute('data-colwidth');
    const widths = widthAttr && /^\d+(,\d+)*$/.test(widthAttr) ? widthAttr.split(',').map((s) => Number(s)) : null;
    const colspan = Number(dom.getAttribute('colspan') || 1);
    const result: Record<string, any> = {
        colspan,
        rowspan: Number(dom.getAttribute('rowspan') || 1),
        colwidth: widths && widths.length === colspan ? widths : null
    };

    for (const prop in extraAttrs) {
        const getter = extraAttrs[prop].getFromDOM;
        const value = getter && getter(dom);

        if (value != null) result[prop] = value;
    }

    return result;
}

function setCellAttrs(node: { attrs: Attrs }, extraAttrs: Record<string, CellAttributeSpec>): Record<string, any> {
    const attrs: Record<string, any> = {};

    if (node.attrs['colspan'] !== 1) attrs['colspan'] = node.attrs['colspan'];

    if (node.attrs['rowspan'] !== 1) attrs['rowspan'] = node.attrs['rowspan'];

    if (node.attrs['colwidth']) attrs['data-colwidth'] = node.attrs['colwidth'].join(',');

    for (const prop in extraAttrs) {
        const setter = extraAttrs[prop].setDOMAttr;

        if (setter) setter(node.attrs[prop], attrs);
    }

    return attrs;
}

function validateColwidth(value: unknown): void {
    if (value === null) return;

    if (!Array.isArray(value)) throw new TypeError('colwidth must be null or an array');

    for (const item of value) if (typeof item !== 'number') throw new TypeError('colwidth must be null or an array of numbers');
}

/**
 * Builds the node specs of a table, its rows and its two kinds of cell, ready to be merged into
 * the nodes of a schema. Each carries a `tableRole` spec property that the rest of the table code
 * finds it by, whatever name the schema gives it.
 *
 * @group Function
 */
export function tableNodes(options: TableNodesOptions): { table: NodeSpec; table_row: NodeSpec; table_cell: NodeSpec; table_header: NodeSpec } {
    const extraAttrs = options.cellAttributes || {};
    const cellAttrs: Record<string, AttributeSpec> = {
        colspan: { default: 1, validate: 'number' },
        rowspan: { default: 1, validate: 'number' },
        colwidth: { default: null, validate: validateColwidth }
    };

    for (const prop in extraAttrs) cellAttrs[prop] = { default: extraAttrs[prop].default, validate: extraAttrs[prop].validate };

    return {
        table: {
            content: 'table_row+',
            tableRole: 'table',
            isolating: true,
            group: options.tableGroup,
            parseDOM: [{ tag: 'table' }],
            toDOM: () => ['table', ['tbody', 0]]
        },
        table_row: {
            content: '(table_cell | table_header)*',
            tableRole: 'row',
            parseDOM: [{ tag: 'tr' }],
            toDOM: () => ['tr', 0]
        },
        table_cell: {
            content: options.cellContent,
            attrs: cellAttrs,
            tableRole: 'cell',
            isolating: true,
            parseDOM: [{ tag: 'td', getAttrs: (dom: HTMLElement) => getCellAttrs(dom, extraAttrs) }],
            toDOM: (node) => ['td', setCellAttrs(node, extraAttrs), 0]
        },
        table_header: {
            content: options.cellContent,
            attrs: cellAttrs,
            tableRole: 'header_cell',
            isolating: true,
            parseDOM: [{ tag: 'th', getAttrs: (dom: HTMLElement) => getCellAttrs(dom, extraAttrs) }],
            toDOM: (node) => ['th', setCellAttrs(node, extraAttrs), 0]
        }
    };
}

/**
 * The table node types of a schema, found by their `tableRole` and cached on the schema.
 *
 * @group Function
 */
export function tableNodeTypes(schema: Schema): TableNodeTypes {
    let result = schema.cached['tableNodeTypes'] as TableNodeTypes | undefined;

    if (!result) {
        const found: Record<string, NodeType> = {};

        for (const name in schema.nodes) {
            const type = schema.nodes[name];
            const role = type.spec['tableRole'];

            if (role) found[role] = type;
        }

        result = schema.cached['tableNodeTypes'] = found as unknown as TableNodeTypes;
    }

    return result;
}
