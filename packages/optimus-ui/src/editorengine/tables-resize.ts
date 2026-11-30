import { Decoration, DecorationSet } from './decorations';
import type { Attrs, Node } from './model';
import { Plugin, PluginKey } from './state';
import type { EditorState, Transaction } from './state';
import type { NodeView, NodeViewConstructor } from './view';
import type { EditorView } from './view';
import { TableMap } from './tables-map';
import { tableNodeTypes } from './tables-schema';
import { cellAround, pointsAtCell } from './tables-util';

/**
 * The key of the column resizing plugin. Its state is a {@link ResizeState}.
 *
 * @group Interface
 */
export const columnResizingPluginKey = new PluginKey<ResizeState>('tableColumnResizing');

/**
 * Builds the node view of a table.
 *
 * @group Interface
 */
export type TableViewConstructor = new (node: Node, defaultCellMinWidth: number, view: EditorView) => NodeView;

/**
 * What {@link columnResizing} is configured with.
 *
 * @group Interface
 */
export interface ColumnResizingOptions {
    /**
     * How close to a cell's side the mouse has to be to grab the resize handle. Default 5.
     */
    handleWidth?: number;
    /**
     * The narrowest a column can be dragged to. Default 25.
     */
    cellMinWidth?: number;
    /**
     * The width columns without an explicit one are laid out with. Default 100.
     */
    defaultCellMinWidth?: number;
    /**
     * Whether the right edge of the last column can be dragged. Default true.
     */
    lastColumnResizable?: boolean;
    /**
     * The node view used for tables, which keeps the `<colgroup>` in step with the cells' widths.
     * Pass `null` to render tables with `toDOM` and no widths.
     */
    View?: TableViewConstructor | null;
}

/**
 * The node view of a table: a `tableWrapper` div around a `<table>` that carries a `<colgroup>`
 * with one `<col>` per column, sized from the cells' `colwidth`, in front of the `<tbody>` the
 * rows go into.
 *
 * @group Interface
 */
export class TableView implements NodeView {
    readonly dom: HTMLElement;

    readonly table: HTMLTableElement;

    readonly colgroup: HTMLTableColElement;

    readonly contentDOM: HTMLElement;

    constructor(
        public node: Node,
        readonly defaultCellMinWidth: number
    ) {
        this.dom = document.createElement('div');
        this.dom.className = 'tableWrapper';
        this.table = this.dom.appendChild(document.createElement('table'));
        this.table.style.setProperty('--default-cell-min-width', `${defaultCellMinWidth}px`);
        this.colgroup = this.table.appendChild(document.createElement('colgroup'));

        updateColumnsOnResize(node, this.colgroup, this.table, defaultCellMinWidth);

        this.contentDOM = this.table.appendChild(document.createElement('tbody'));
    }

    update(node: Node): boolean {
        if (node.type !== this.node.type) return false;

        this.node = node;

        updateColumnsOnResize(node, this.colgroup, this.table, this.defaultCellMinWidth);

        return true;
    }

    /**
     * The widths are written straight into the DOM, so the editor must not take them for edits.
     */
    ignoreMutation(record: MutationRecord): boolean {
        return record.target === this.table || this.colgroup.contains(record.target);
    }
}

/**
 * Brings the `<col>` elements of a table in line with the column widths of its first row. A column
 * can be overridden - while it is being dragged - without touching the document. The table is
 * given a fixed width when every column has one, and a minimum width otherwise.
 *
 * @group Function
 */
export function updateColumnsOnResize(node: Node, colgroup: HTMLElement, table: HTMLElement, defaultCellMinWidth: number, overrideCol?: number, overrideValue?: number): void {
    let totalWidth = 0;
    let fixedWidth = true;
    let nextDOM = colgroup.firstChild as HTMLElement | null;
    const row = node.firstChild;

    if (!row) return;

    for (let i = 0, col = 0; i < row.childCount; i++) {
        const { colspan, colwidth } = row.child(i).attrs;

        for (let j = 0; j < colspan; j++, col++) {
            const hasWidth = overrideCol === col ? overrideValue : colwidth && colwidth[j];
            const cssWidth = hasWidth ? hasWidth + 'px' : '';

            totalWidth += hasWidth || defaultCellMinWidth;

            if (!hasWidth) fixedWidth = false;

            if (!nextDOM) {
                const colElement = document.createElement('col');

                colElement.style.width = cssWidth;
                colgroup.appendChild(colElement);
            } else {
                if (nextDOM.style.width !== cssWidth) nextDOM.style.width = cssWidth;

                nextDOM = nextDOM.nextSibling as HTMLElement | null;
            }
        }
    }

    while (nextDOM) {
        const after = nextDOM.nextSibling as HTMLElement | null;

        nextDOM.parentNode?.removeChild(nextDOM);
        nextDOM = after;
    }

    if (fixedWidth) {
        table.style.width = totalWidth + 'px';
        table.style.minWidth = '';
    } else {
        table.style.width = '';
        table.style.minWidth = totalWidth + 'px';
    }
}

/**
 * The state of the column resizing plugin: the cell whose right edge the mouse is over (or -1), and
 * the drag in progress, if any.
 *
 * @group Interface
 */
export class ResizeState {
    constructor(
        readonly activeHandle: number,
        readonly dragging: { startX: number; startWidth: number } | false
    ) {}

    apply(tr: Transaction): ResizeState {
        const action = tr.getMeta(columnResizingPluginKey) as { setHandle?: number; setDragging?: { startX: number; startWidth: number } | null } | undefined;

        if (action && action.setHandle != null) return new ResizeState(action.setHandle, false);

        if (action && action.setDragging !== undefined) return new ResizeState(this.activeHandle, action.setDragging || false);

        if (this.activeHandle > -1 && tr.docChanged) {
            let handle = tr.mapping.map(this.activeHandle, -1);

            if (!pointsAtCell(tr.doc.resolve(handle))) handle = -1;

            return new ResizeState(handle, this.dragging);
        }

        return this;
    }
}

/**
 * A plugin that lets the user drag the right border of a cell to resize its column. The widths
 * are stored in the cells' `colwidth` attribute, and the table is drawn by the {@link TableView} node
 * view. The plugin adds a `resize-cursor` class to the editor while the mouse is over a border,
 * and draws a `column-resize-handle` element in the cells of the column.
 *
 * @group Function
 */
export function columnResizing({ handleWidth = 5, cellMinWidth = 25, defaultCellMinWidth = 100, View = TableView, lastColumnResizable = true }: ColumnResizingOptions = {}): Plugin<ResizeState> {
    const plugin: Plugin<ResizeState> = new Plugin<ResizeState>({
        key: columnResizingPluginKey,
        state: {
            init(_config, state) {
                const nodeViews = plugin.props.nodeViews;
                const tableName = tableNodeTypes(state.schema).table.name;

                if (View && nodeViews) nodeViews[tableName] = ((node: Node, view: EditorView) => new View(node, defaultCellMinWidth, view)) as NodeViewConstructor;

                return new ResizeState(-1, false);
            },
            apply(tr, prev) {
                return prev.apply(tr);
            }
        },
        props: {
            attributes: (state): Record<string, string> => {
                const pluginState = columnResizingPluginKey.getState(state);

                return pluginState && pluginState.activeHandle > -1 ? { class: 'resize-cursor' } : {};
            },
            handleDOMEvents: {
                mousemove: (view, event) => {
                    safely(() => handleMouseMove(view, event, handleWidth, lastColumnResizable));
                },
                mouseleave: (view) => {
                    safely(() => handleMouseLeave(view));
                },
                mousedown: (view, event) => {
                    return safely(() => handleMouseDown(view, event, cellMinWidth, defaultCellMinWidth)) ?? false;
                }
            },
            decorations: (state) => {
                const pluginState = columnResizingPluginKey.getState(state);

                if (pluginState && pluginState.activeHandle > -1) return handleDecorations(state, pluginState.activeHandle);

                return undefined;
            },
            nodeViews: {}
        }
    });

    return plugin;
}

/**
 * Runs an event handler, swallowing whatever it throws: a hover over a cell border must never take
 * the editor down.
 */
function safely<T>(f: () => T): T | undefined {
    try {
        return f();
    } catch {
        return undefined;
    }
}

function handleMouseMove(view: EditorView, event: MouseEvent, handleWidth: number, lastColumnResizable: boolean): void {
    if (!view.editable) return;

    const pluginState = columnResizingPluginKey.getState(view.state);

    if (!pluginState || pluginState.dragging) return;

    const target = domCellAround(view, event.target);
    let cell = -1;

    if (target) {
        const { left, right } = target.getBoundingClientRect();

        if (event.clientX - left <= handleWidth) cell = edgeCell(view, event, 'left', handleWidth);
        else if (right - event.clientX <= handleWidth) cell = edgeCell(view, event, 'right', handleWidth);
    }

    if (cell !== pluginState.activeHandle) {
        if (!lastColumnResizable && cell !== -1) {
            const $cell = view.state.doc.resolve(cell);
            const table = $cell.node(-1);
            const map = TableMap.get(table);
            const tableStart = $cell.start(-1);

            if (map.colCount($cell.pos - tableStart) + $cell.nodeAfter!.attrs['colspan'] - 1 === map.width - 1) return;
        }

        updateHandle(view, cell);
    }
}

function handleMouseLeave(view: EditorView): void {
    if (!view.editable) return;

    const pluginState = columnResizingPluginKey.getState(view.state);

    if (pluginState && pluginState.activeHandle > -1 && !pluginState.dragging) updateHandle(view, -1);
}

function handleMouseDown(view: EditorView, event: MouseEvent, cellMinWidth: number, defaultCellMinWidth: number): boolean {
    if (!view.editable) return false;

    const win = view.dom.ownerDocument.defaultView ?? window;
    const pluginState = columnResizingPluginKey.getState(view.state);

    if (!pluginState || pluginState.activeHandle === -1 || pluginState.dragging) return false;

    const cell = view.state.doc.nodeAt(pluginState.activeHandle);

    if (!cell) return false;

    const width = currentColWidth(view, pluginState.activeHandle, cell.attrs);

    view.dispatch(view.state.tr.setMeta(columnResizingPluginKey, { setDragging: { startX: event.clientX, startWidth: width } }));

    const finish = (upEvent: MouseEvent): void => {
        win.removeEventListener('mouseup', finish);
        win.removeEventListener('mousemove', move);

        safely(() => {
            if (view.isDestroyed) return;

            const current = columnResizingPluginKey.getState(view.state);

            if (current?.dragging) {
                updateColumnWidth(view, current.activeHandle, draggedWidth(current.dragging, upEvent, cellMinWidth));
                view.dispatch(view.state.tr.setMeta(columnResizingPluginKey, { setDragging: null }));
            }
        });
    };
    const move = (moveEvent: MouseEvent): void => {
        /* The button was released outside the window, where no mouseup reaches us. */
        if (!moveEvent.buttons) return finish(moveEvent);

        safely(() => {
            const current = columnResizingPluginKey.getState(view.state);

            if (current?.dragging) displayColumnWidth(view, current.activeHandle, draggedWidth(current.dragging, moveEvent, cellMinWidth), defaultCellMinWidth);
        });
    };

    displayColumnWidth(view, pluginState.activeHandle, width, defaultCellMinWidth);
    win.addEventListener('mouseup', finish);
    win.addEventListener('mousemove', move);
    event.preventDefault();

    return true;
}

function currentColWidth(view: EditorView, cellPos: number, { colspan, colwidth }: Attrs): number {
    const width = colwidth && colwidth[colwidth.length - 1];

    if (width) return width;

    let dom = view.nodeDOM(cellPos) as HTMLElement | null;

    if (!dom || typeof dom.offsetWidth !== 'number') {
        const found = view.domAtPos(cellPos);

        dom = found.node.childNodes[found.offset] as HTMLElement;
    }

    let domWidth = dom.offsetWidth;
    let parts = colspan;

    if (colwidth) {
        for (let i = 0; i < colspan; i++) {
            if (colwidth[i]) {
                domWidth -= colwidth[i];
                parts--;
            }
        }
    }

    return domWidth / parts;
}

function domCellAround(view: EditorView, target: EventTarget | null): HTMLElement | null {
    let node = target as globalThis.Node | null;

    while (node && node.nodeName !== 'TD' && node.nodeName !== 'TH') node = node === view.dom ? null : node.parentNode;

    return node as HTMLElement | null;
}

function edgeCell(view: EditorView, event: MouseEvent, side: 'left' | 'right', handleWidth: number): number {
    const offset = side === 'right' ? -handleWidth : handleWidth;
    const found = view.posAtCoords({ left: event.clientX + offset, top: event.clientY });

    if (!found) return -1;

    const $cell = cellAround(view.state.doc.resolve(found.pos));

    if (!$cell) return -1;

    if (side === 'right') return $cell.pos;

    const map = TableMap.get($cell.node(-1));
    const start = $cell.start(-1);
    const index = map.map.indexOf($cell.pos - start);

    return index % map.width === 0 ? -1 : start + map.map[index - 1];
}

function draggedWidth(dragging: { startX: number; startWidth: number }, event: MouseEvent, resizeMinWidth: number): number {
    const offset = event.clientX - dragging.startX;

    return Math.max(resizeMinWidth, dragging.startWidth + offset);
}

function updateHandle(view: EditorView, value: number): void {
    view.dispatch(view.state.tr.setMeta(columnResizingPluginKey, { setHandle: value }));
}

function updateColumnWidth(view: EditorView, cell: number, width: number): void {
    const $cell = view.state.doc.resolve(cell);
    const table = $cell.node(-1);
    const map = TableMap.get(table);
    const start = $cell.start(-1);
    const col = map.colCount($cell.pos - start) + $cell.nodeAfter!.attrs['colspan'] - 1;
    const tr = view.state.tr;

    for (let row = 0; row < map.height; row++) {
        const mapIndex = row * map.width + col;

        /* A cell that hangs down from the row above was already handled there. */
        if (row && map.map[mapIndex] === map.map[mapIndex - map.width]) continue;

        const pos = map.map[mapIndex];
        const attrs = table.nodeAt(pos)!.attrs;
        const index = attrs['colspan'] === 1 ? 0 : col - map.colCount(pos);

        if (attrs['colwidth'] && attrs['colwidth'][index] === width) continue;

        const colwidth: number[] = attrs['colwidth'] ? attrs['colwidth'].slice() : new Array<number>(attrs['colspan']).fill(0);

        colwidth[index] = width;
        tr.setNodeMarkup(start + pos, null, { ...attrs, colwidth });
    }

    if (tr.docChanged) view.dispatch(tr);
}

function displayColumnWidth(view: EditorView, cell: number, width: number, defaultCellMinWidth: number): void {
    const $cell = view.state.doc.resolve(cell);
    const table = $cell.node(-1);
    const start = $cell.start(-1);
    const col = TableMap.get(table).colCount($cell.pos - start) + $cell.nodeAfter!.attrs['colspan'] - 1;
    const dom = findTableDOM(view, start - 1);

    if (!dom || !dom.firstChild || dom.firstChild.nodeName !== 'COLGROUP') return;

    updateColumnsOnResize(table, dom.firstChild as HTMLElement, dom, defaultCellMinWidth, col, width);
}

/**
 * The `<table>` element a table position is rendered as - the node view's wrapper holds it, a
 * plain `toDOM` table is it.
 */
function findTableDOM(view: EditorView, tablePos: number): HTMLElement | null {
    const rendered = view.nodeDOM(tablePos);

    if (rendered && rendered.nodeType === 1) {
        const element = rendered as HTMLElement;

        if (element.nodeName === 'TABLE') return element;

        const inner = element.querySelector('table');

        if (inner) return inner;
    }

    let dom: globalThis.Node | null = view.domAtPos(tablePos + 1).node;

    while (dom && dom.nodeName !== 'TABLE') dom = dom.parentNode;

    return dom as HTMLElement | null;
}

function handleDecorations(state: EditorState, cell: number): DecorationSet {
    const decorations: Decoration[] = [];
    const $cell = state.doc.resolve(cell);
    const table = $cell.node(-1);

    if (!table) return DecorationSet.empty;

    const map = TableMap.get(table);
    const start = $cell.start(-1);
    const col = map.colCount($cell.pos - start) + $cell.nodeAfter!.attrs['colspan'] - 1;

    for (let row = 0; row < map.height; row++) {
        const index = col + row * map.width;

        if ((col === map.width - 1 || map.map[index] !== map.map[index + 1]) && (row === 0 || map.map[index] !== map.map[index - map.width])) {
            const cellPos = map.map[index];
            const cellSize = table.nodeAt(cellPos)!.nodeSize;
            const dom = document.createElement('div');

            dom.className = 'column-resize-handle';

            if (columnResizingPluginKey.getState(state)?.dragging) decorations.push(Decoration.node(start + cellPos, start + cellPos + cellSize, { class: 'column-resize-dragging' }));

            decorations.push(Decoration.widget(start + cellPos + cellSize - 1, dom));
        }
    }

    return DecorationSet.create(state.doc, decorations);
}
