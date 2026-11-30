import type { Mark, Node } from './model';
import { AllSelection, NodeSelection, Plugin, PluginKey, Selection, TextSelection } from './state';
import type { Command, EditorState, Transaction } from './state';

/**
 * Where the selection was: enough to put an equivalent one back on a document that is a snapshot,
 * not the document the selection was made on.
 *
 * @group Interface
 */
export interface HistorySelection {
    kind: 'text' | 'node' | 'all';
    anchor: number;
    head: number;
}

/**
 * One undo or redo step: the whole document, the selection and the stored marks as they were when
 * the step was recorded. Documents are immutable and share their untouched subtrees, so a snapshot
 * costs only what the change replaced.
 *
 * @group Interface
 */
export interface HistoryEntry {
    doc: Node;
    selection: HistorySelection;
    storedMarks: readonly Mark[] | null;
    time: number;
}

/**
 * The state of the history plugin.
 *
 * @group Interface
 */
export interface HistoryState {
    /** Steps that can be undone, the oldest first. */
    done: readonly HistoryEntry[];
    /** Steps that can be redone, the most recently undone last. */
    undone: readonly HistoryEntry[];
    /** Time of the last recorded change, or 0 when the next change has to start a new group. */
    prevTime: number;
    /** Where the cursor ended up after the last recorded change when that was a typing-like one, or -1. */
    prevPos: number;
}

/**
 * Options of the history plugin.
 *
 * @group Interface
 */
export interface HistoryOptions {
    /** The maximum number of undo steps kept. Defaults to 100. */
    depth?: number;
    /** The pause in milliseconds after which typing starts a new step. Defaults to 500. */
    newGroupDelay?: number;
}

/**
 * The key of the history plugin, to read its state with.
 *
 * @group Variable
 */
export const historyKey = new PluginKey<HistoryState>('history');

const HISTORY_META = 'history$';
const CLOSE_META = 'closeHistory';
const ADD_META = 'addToHistory';

function snapshotSelection(selection: Selection): HistorySelection {
    const kind = selection instanceof NodeSelection ? 'node' : selection instanceof AllSelection ? 'all' : 'text';

    return { kind, anchor: selection.anchor, head: selection.head };
}

function restoreSelection(doc: Node, snapshot: HistorySelection): Selection {
    const size = doc.content.size;
    const anchor = Math.min(snapshot.anchor, size);
    const head = Math.min(snapshot.head, size);

    if (snapshot.kind === 'all') return new AllSelection(doc);

    if (snapshot.kind === 'node') {
        const node = doc.resolve(anchor).nodeAfter;

        if (node && NodeSelection.isSelectable(node)) return NodeSelection.create(doc, anchor);

        return Selection.near(doc.resolve(anchor));
    }

    return Selection.between(doc.resolve(anchor), doc.resolve(head));
}

function entryOf(state: EditorState, time: number): HistoryEntry {
    return { doc: state.doc, selection: snapshotSelection(state.selection), storedMarks: state.storedMarks, time };
}

/**
 * Whether a transaction is a piece of typing: text going in or coming out of one textblock, next to
 * where the previous such piece happened, with a collapsed cursor.
 */
function isTypingLike(tr: Transaction, oldState: EditorState): boolean {
    const selection = oldState.selection;

    if (!(selection instanceof TextSelection) || !selection.empty || tr.mapping.maps.length !== 1) return false;

    const ranges = tr.mapping.maps[0].ranges;

    if (ranges.length !== 3) return false;

    const [start, oldSize, newSize] = ranges;
    const $start = oldState.doc.resolve(start);

    if (!$start.parent.inlineContent || start + oldSize > $start.end()) return false;

    return !newSize || tr.doc.textBetween(start, start + newSize, '', '\ufffc').length === newSize;
}

/**
 * Whether a typing-like change happens where the previous one left the cursor.
 */
function isAdjacent(tr: Transaction, prevPos: number): boolean {
    if (prevPos < 0) return false;

    const [start, oldSize] = tr.mapping.maps[0].ranges;

    return start <= prevPos && prevPos <= start + oldSize;
}

function applyTransaction(history: HistoryState, oldState: EditorState, newState: EditorState, tr: Transaction, options: Required<HistoryOptions>): HistoryState {
    const flag = tr.getMeta(HISTORY_META) as { undo?: boolean; redo?: boolean } | undefined;

    if (flag) {
        if (flag.undo) return { done: history.done.slice(0, -1), undone: history.undone.concat(entryOf(oldState, tr.time)), prevTime: 0, prevPos: -1 };

        return { done: history.done.concat(entryOf(oldState, tr.time)), undone: history.undone.slice(0, -1), prevTime: 0, prevPos: -1 };
    }

    if (tr.getMeta(CLOSE_META)) history = { ...history, prevTime: 0 };

    if (tr.before === tr.doc || tr.before.eq(tr.doc)) return history;

    const root = tr.getMeta('appendedTransaction') as Transaction | undefined;

    if (root) {
        // A change a plugin appended in answer to another transaction belongs to that one's step.
        if (root.getMeta(HISTORY_META)) return history;

        if (root.getMeta(ADD_META) === false) return history;

        if (root.before !== root.doc && !root.before.eq(root.doc)) return { ...history, prevTime: tr.time };
    }

    if (tr.getMeta(ADD_META) === false) return { ...history, prevTime: 0, prevPos: -1 };

    const typing = isTypingLike(tr, oldState);
    const group = typing && history.done.length > 0 && history.prevTime > 0 && tr.time - history.prevTime < options.newGroupDelay && isAdjacent(tr, history.prevPos);
    let done = history.done;

    if (!group) {
        done = done.concat(entryOf(oldState, tr.time));

        if (done.length > options.depth) done = done.slice(done.length - options.depth);
    }

    return { done, undone: [], prevTime: tr.time, prevPos: typing ? newState.selection.head : -1 };
}

/**
 * Creates the history plugin. It keeps whole-document snapshots rather than inverted steps, so a
 * step can be restored whatever happened to the document in between.
 *
 * Transactions with the meta `addToHistory` set to false change the document without leaving a step.
 * Typing within `newGroupDelay` of the previous typing is one step.
 *
 * @group Function
 */
export function history(config: HistoryOptions = {}): Plugin {
    const options: Required<HistoryOptions> = { depth: config.depth ?? 100, newGroupDelay: config.newGroupDelay ?? 500 };

    return new Plugin<HistoryState>({
        key: historyKey,
        state: {
            init: () => ({ done: [], undone: [], prevTime: 0, prevPos: -1 }),
            apply: (tr, value, oldState, newState) => applyTransaction(value, oldState, newState, tr, options)
        },
        props: {
            handleDOMEvents: {
                beforeinput: (view, event: InputEvent) => {
                    const command = event.inputType === 'historyUndo' ? undo : event.inputType === 'historyRedo' ? redo : null;

                    if (!command) return false;

                    event.preventDefault();

                    return command(view.state, (tr) => view.dispatch(tr));
                }
            }
        }
    });
}

function restore(state: EditorState, entry: HistoryEntry, flag: { undo?: boolean; redo?: boolean }): Transaction {
    const tr = state.tr;

    tr.replaceDoc(entry.doc);
    tr.setSelection(restoreSelection(tr.doc, entry.selection));

    if (entry.storedMarks) tr.setStoredMarks(entry.storedMarks);

    tr.setMeta(HISTORY_META, flag);

    return tr.scrollIntoView();
}

/**
 * Undoes the last step. Returns false when there is nothing to undo.
 *
 * @group Command
 */
export const undo: Command = (state, dispatch) => {
    const history = historyKey.getState(state);

    if (!history || !history.done.length) return false;

    if (dispatch) dispatch(restore(state, history.done[history.done.length - 1], { undo: true }));

    return true;
};

/**
 * Redoes the last undone step. Returns false when there is nothing to redo.
 *
 * @group Command
 */
export const redo: Command = (state, dispatch) => {
    const history = historyKey.getState(state);

    if (!history || !history.undone.length) return false;

    if (dispatch) dispatch(restore(state, history.undone[history.undone.length - 1], { redo: true }));

    return true;
};

/**
 * The number of steps that can be undone.
 *
 * @group Function
 */
export function undoDepth(state: EditorState): number {
    const history = historyKey.getState(state);

    return history ? history.done.length : 0;
}

/**
 * The number of steps that can be redone.
 *
 * @group Function
 */
export function redoDepth(state: EditorState): number {
    const history = historyKey.getState(state);

    return history ? history.undone.length : 0;
}

/**
 * Marks a transaction so that its change, or the next one, starts a new step instead of joining the
 * previous one.
 *
 * @group Function
 */
export function closeHistory(tr: Transaction): Transaction {
    return tr.setMeta(CLOSE_META, true);
}
