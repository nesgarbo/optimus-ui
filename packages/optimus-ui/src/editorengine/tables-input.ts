import type { ResolvedPos } from './model';
import { Selection, TextSelection } from './state';
import type { Command, EditorState, Transaction } from './state';
import type { EditorView } from './view';
import { deleteCellSelection } from './tables-commands';
import { CellSelection } from './tables-selection';
import { cellAround, inSameTable, nextCell, roleOf, tableEditingKey } from './tables-util';

function maybeSetSelection(state: EditorState, dispatch: ((tr: Transaction) => void) | undefined, selection: Selection): boolean {
    if (selection.eq(state.selection)) return false;

    if (dispatch) dispatch(state.tr.setSelection(selection).scrollIntoView());

    return true;
}

/**
 * Where the cursor sits at the very edge of a cell - the position before the cell - when it is at
 * the visual end of its text in the given direction, or null when it is not.
 */
function atEndOfCell(view: EditorView, axis: 'horiz' | 'vert', dir: number): number | null {
    if (!(view.state.selection instanceof TextSelection)) return null;

    const { $head } = view.state.selection;

    for (let d = $head.depth - 1; d >= 0; d--) {
        const parent = $head.node(d);

        if ((dir < 0 ? $head.index(d) : $head.indexAfter(d)) !== (dir < 0 ? 0 : parent.childCount)) return null;

        const role = roleOf(parent);

        if (role === 'cell' || role === 'header_cell') {
            const cellPos = $head.before(d);
            const direction = axis === 'vert' ? (dir > 0 ? 'down' : 'up') : dir > 0 ? 'right' : 'left';

            return view.endOfTextblock(direction) ? cellPos : null;
        }
    }

    return null;
}

/**
 * An arrow key: from a cell selection, collapses to the head cell; at the edge of a cell, moves
 * into the neighbouring cell instead of getting stuck against its border.
 */
function arrow(axis: 'horiz' | 'vert', dir: number): Command {
    return (state, dispatch, view) => {
        if (!view) return false;

        const sel = state.selection;

        if (sel instanceof CellSelection) return maybeSetSelection(state, dispatch, Selection.near(sel.$headCell, dir));

        if (axis !== 'horiz' && !sel.empty) return false;

        const end = atEndOfCell(view, axis, dir);

        if (end == null) return false;

        if (axis === 'horiz') return maybeSetSelection(state, dispatch, Selection.near(state.doc.resolve(sel.head + dir), dir));

        const $cell = state.doc.resolve(end);
        const $next = nextCell($cell, axis, dir);
        let newSel: Selection;

        if ($next) newSel = Selection.near($next, 1);
        else if (dir < 0) newSel = Selection.near(state.doc.resolve($cell.before(-1)), -1);
        else newSel = Selection.near(state.doc.resolve($cell.after(-1)), 1);

        return maybeSetSelection(state, dispatch, newSel);
    };
}

/**
 * Shift and an arrow key: starts a cell selection from the cell the cursor is at the edge of, or
 * grows the one there is.
 */
function shiftArrow(axis: 'horiz' | 'vert', dir: number): Command {
    return (state, dispatch, view) => {
        if (!view) return false;

        const sel = state.selection;
        let cellSel: CellSelection;

        if (sel instanceof CellSelection) {
            cellSel = sel;
        } else {
            const end = atEndOfCell(view, axis, dir);

            if (end == null) return false;

            cellSel = new CellSelection(state.doc.resolve(end));
        }

        const $head = nextCell(cellSel.$headCell, axis, dir);

        if (!$head) return false;

        return maybeSetSelection(state, dispatch, new CellSelection(cellSel.$anchorCell, $head));
    };
}

const commands = {
    ArrowLeft: arrow('horiz', -1),
    ArrowRight: arrow('horiz', 1),
    ArrowUp: arrow('vert', -1),
    ArrowDown: arrow('vert', 1),
    'Shift-ArrowLeft': shiftArrow('horiz', -1),
    'Shift-ArrowRight': shiftArrow('horiz', 1),
    'Shift-ArrowUp': shiftArrow('vert', -1),
    'Shift-ArrowDown': shiftArrow('vert', 1),
    Backspace: deleteCellSelection,
    Delete: deleteCellSelection
} as const satisfies Record<string, Command>;

/**
 * The key handler of the table plugin: arrows moving between cells, shift-arrows selecting cells,
 * Backspace and Delete clearing the selected cells.
 *
 * @group Function
 */
export function handleKeyDown(view: EditorView, event: KeyboardEvent): boolean {
    try {
        if (event.altKey) return false;

        let name: string = event.key;

        if (name.startsWith('Arrow')) {
            if (event.ctrlKey || event.metaKey) return false;

            if (event.shiftKey) name = 'Shift-' + name;
        } else if (name === 'Backspace' || name === 'Delete') {
            /* Mod-Backspace and Mod-Delete clear the cells as well; Shift-Delete is cut. */
            if (event.shiftKey) return false;
        } else {
            return false;
        }

        const command = (commands as Record<string, Command | undefined>)[name];

        if (!command || !command(view.state, (tr) => view.dispatch(tr), view)) return false;

        event.preventDefault();

        return true;
    } catch {
        return false;
    }
}

function domInCell(view: EditorView, dom: EventTarget | null): HTMLElement | null {
    for (let node = dom as globalThis.Node | null; node && node !== view.dom; node = node.parentNode) if (node.nodeName === 'TD' || node.nodeName === 'TH') return node as HTMLElement;

    return null;
}

function cellUnderMouse(view: EditorView, event: MouseEvent): ResolvedPos | null {
    const mousePos = view.posAtCoords({ left: event.clientX, top: event.clientY });

    if (!mousePos) return null;

    const { inside, pos } = mousePos;

    return (inside >= 0 && cellAround(view.state.doc.resolve(inside))) || cellAround(view.state.doc.resolve(pos));
}

/**
 * Mouse down inside a cell: starts tracking the mouse, so that dragging into another cell turns
 * the selection into a cell selection; with shift held it extends the selection to the clicked
 * cell. The tracking listeners live on the view's root and remove themselves on mouse up.
 *
 * @group Function
 */
export function handleMouseDown(view: EditorView, startEvent: MouseEvent): void {
    try {
        if (startEvent.button !== 0) return;

        if (startEvent.ctrlKey || startEvent.metaKey) return;

        const startDOMCell = domInCell(view, startEvent.target);
        let $anchor: ResolvedPos | null;

        const setCellSelection = ($anchorCell: ResolvedPos, event: MouseEvent): void => {
            let $head = cellUnderMouse(view, event);
            const starting = tableEditingKey.getState(view.state) == null;

            if (!$head || !inSameTable($anchorCell, $head)) {
                if (starting) $head = $anchorCell;
                else return;
            }

            const selection = new CellSelection($anchorCell, $head);

            if (starting || !view.state.selection.eq(selection)) {
                const tr = view.state.tr.setSelection(selection);

                if (starting) tr.setMeta(tableEditingKey, $anchorCell.pos);

                view.dispatch(tr);
            }
        };

        if (startEvent.shiftKey && view.state.selection instanceof CellSelection) {
            setCellSelection(view.state.selection.$anchorCell, startEvent);
            startEvent.preventDefault();
        } else if (startEvent.shiftKey && startDOMCell && ($anchor = cellAround(view.state.selection.$anchor)) != null && cellUnderMouse(view, startEvent)?.pos !== $anchor.pos) {
            setCellSelection($anchor, startEvent);
            startEvent.preventDefault();
        } else if (!startDOMCell) {
            return;
        }

        const root = view.root;
        const stop = (): void => {
            root.removeEventListener('mouseup', stop);
            root.removeEventListener('dragstart', stop);
            root.removeEventListener('mousemove', move);

            try {
                if (!view.isDestroyed && tableEditingKey.getState(view.state) != null) view.dispatch(view.state.tr.setMeta(tableEditingKey, -1));
            } catch {
                /* The view went away under the listener. */
            }
        };
        const move = (_event: Event): void => {
            try {
                const event = _event as MouseEvent;
                const anchor = tableEditingKey.getState(view.state);
                let $anchorCell: ResolvedPos | null = null;

                if (anchor != null) {
                    $anchorCell = view.state.doc.resolve(anchor);
                } else if (domInCell(view, event.target) !== startDOMCell) {
                    $anchorCell = cellUnderMouse(view, startEvent);

                    if (!$anchorCell) return stop();
                }

                if ($anchorCell) setCellSelection($anchorCell, event);
            } catch {
                stop();
            }
        };

        root.addEventListener('mouseup', stop);
        root.addEventListener('dragstart', stop);
        root.addEventListener('mousemove', move);
    } catch {
        /* Table selection is a nicety: a failure must not break the click. */
    }
}
