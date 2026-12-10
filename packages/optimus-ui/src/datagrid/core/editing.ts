/**
 * `editingPlugin()`: cell and row editing, validation (also asynchronous), typed text read by data type, paste, fill and clear into editable cells.
 *
 * The grid never changes its rows. Every way of writing a value (typing, a row save, paste, fill, replace, undo, revert, `setValue`) ends in
 * one `cellEdit` event with a list of changes and an origin, and the application writes them to its data (`applyCellChanges`).
 */
import type {
    DataGridBlockResult,
    DataGridCellAddress,
    DataGridCellChange,
    DataGridCellEditCompleteEvent,
    DataGridDataType,
    DataGridEditMessages,
    DataGridEditOrigin,
    DataGridEditEvent,
    DataGridEditing,
    DataGridEditingApi,
    DataGridEditingKeys,
    DataGridEditingOptions,
    DataGridEditorKind,
    DataGridEditTrigger,
    DataGridKey,
    DataGridPasteEvent,
    DataGridPlugin,
    DataGridRefusedCell,
    DataGridRowEditEvent
} from '@openng/optimus-ui/types/datagrid';
import { cellsOfRange, checkEditValue, lastSelectedRange, readEditText } from './cell-utils';
import { applyChangesToRow, emitCellChanges, makeChangeList } from './changes';
import type { DataGridEngine } from './engine';
import { defineDataGridPlugin, withPluginOptions } from './plugin';
import { normalizeKey } from './rows';
import { countText } from './text';
import { deepEqual, fillText } from './util';

interface Draft {
    error: string | null;
    /** The typed text while it does not read as a value. */
    text?: string;
    value: unknown;
}

interface Session {
    checking: boolean;
    readonly drafts: Map<string, Draft>;
    /** The row object when the edit opened, to tell a new object for the same key. */
    item: unknown;
    readonly key: DataGridKey;
    token: number;
}

interface CellSession extends Session {
    field: string;
    text?: string;
    typed: boolean;
}

type EditTypeEnd = 'enter' | 'tab' | 'outside';

interface CommitOptions {
    fill?: ReadonlyArray<DataGridCellAddress>;
    key?: DataGridKey | undefined;
    originalEvent?: Event | undefined;
    type?: EditTypeEnd;
    value?: unknown;
}

/** Whether a value is a promise. */
function isThenable(value: unknown): value is PromiseLike<string | null> {
    return value !== null && typeof value === 'object' && typeof (value as { then?: unknown }).then === 'function';
}

/** The editing plugin. Its options are set by the `editMode`, `validate`, `cellEditable`... inputs of the root, or here. */
export function editingPlugin(options?: DataGridEditingOptions): DataGridPlugin<DataGridEditingOptions, DataGridEditingApi> {
    const plugin = defineDataGridPlugin<DataGridEditingOptions, DataGridEditingApi>(
        'editing',
        (context) => {
            const engine = context.engine as DataGridEngine;
            const state = context.defineState({ editing: null as DataGridEditing | null, keys: {} as DataGridEditingKeys, revision: 0 }, { affectsRows: false, core: true });
            const opts: DataGridEditingOptions = { editOnDataChange: 'keep', resortOnEdit: true, ...(context.options ?? {}) };
            const listeners = new Set<(event: DataGridEditEvent) => void>();

            let cell: CellSession | null = null;
            const rows = new Map<DataGridKey, Session>();
            let revision = 0;

            const messages = (): DataGridEditMessages => {
                const text = engine.localeText();
                return {
                    invalidBoolean: text.invalidBoolean,
                    invalidDate: text.invalidDate,
                    invalidNumber: text.invalidNumber,
                    invalidValue: text.invalidValue,
                    outOfRange: text.outOfRange,
                    ...opts.messages
                };
            };
            const bump = (): void => {
                state.revision = ++revision;
            };
            const emitEvent = (event: DataGridEditEvent): void => {
                for (const listener of [...listeners]) listener(event);
            };
            const publishKeys = (): void => {
                const record: Record<string, boolean> = {};
                for (const session of rows.values()) record[String(session.key)] = true;
                state.keys = record;
            };
            const publishEditing = (): void => {
                state.editing = cell ? { field: cell.field, key: cell.key, mode: 'cell', revision, typed: cell.typed, ...(cell.text !== undefined ? { text: cell.text } : {}) } : null;
            };

            const itemOf = (key: DataGridKey): unknown => engine.getItemOfKey(key);
            const rowIndexOf = (key: DataGridKey): number => {
                const view = engine.getViewIndexOfKey(key);
                return view >= 0 ? view : engine.rowOfKey(key);
            };
            const dataTypeOf = (field: string): DataGridDataType => engine.getDataType(field);
            const sessionOf = (key: DataGridKey | undefined): Session | undefined => {
                if (key === undefined) return cell ?? (rows.size === 1 ? [...rows.values()][0] : undefined);
                const row = rows.get(normalizeKey(key));
                if (row) return row;
                return cell && normalizeKey(cell.key) === normalizeKey(key) ? cell : undefined;
            };

            // Whether a cell can be written. It does not depend on `editMode`: the original fills and pastes into the cells of editable columns of a grid that
            // only has the plugin, `editMode` decides whether a click or a key opens an editor.
            const isEditable = (field: string, key?: DataGridKey): boolean => {
                if (engine.getColumnDef(field)?.editable !== true) return false;
                if (key === undefined) return true;
                if (engine.rowOfKey(key) < 0) return false;
                // A tree parent that shows the aggregate of its leaves in this column is not editable.
                if (engine.use('tree')?.rollsUp(key, field)) return false;
                const rule = opts.cellEditable;
                if (!rule) return true;
                try {
                    return rule(itemOf(key), field) !== false;
                } catch (error) {
                    engine.reportProblem('editing', 'the cellEditable function threw, so the cell is read only', error);
                    return false;
                }
            };

            const read = (key: DataGridKey, field: string, text: string): ReturnType<typeof readEditText> => {
                const booleanText = [engine.localeText().booleanTrue ?? 'Yes', engine.localeText().booleanFalse ?? 'No'] as const;
                return readEditText(text, { booleanText, dataType: dataTypeOf(field), def: engine.getColumnDef(field), locale: engine.getLocale(), messages: messages(), row: itemOf(key) });
            };

            /** A typed or given value as the value to write: text is read by the data type, other values are checked against it. */
            const normalize = (key: DataGridKey, field: string, input: unknown): { ok: true; value: unknown } | { ok: false; message: string } => {
                if (typeof input === 'string' && dataTypeOf(field) !== 'string') {
                    const reading = read(key, field, input);
                    return reading;
                }
                if (typeof input === 'string' && engine.getColumnDef(field)?.valueParser) return read(key, field, input);
                const problem = checkEditValue(input, dataTypeOf(field), messages());
                return problem ? { message: problem, ok: false } : { ok: true, value: input === undefined ? null : input };
            };

            const runValidate = (value: unknown, key: DataGridKey, field: string): string | null | PromiseLike<string | null> => {
                const validate = opts.validate;
                if (!validate) return null;
                try {
                    return validate(value, itemOf(key), field);
                } catch (error) {
                    engine.reportProblem('editing', 'the validate function threw, so the value was refused', error);
                    return messages().invalidValue;
                }
            };

            const oldValueOf = (key: DataGridKey, field: string): unknown => {
                const value = engine.getValueOfKey(key, field);
                return value === undefined ? null : value;
            };

            const fail = (key: DataGridKey, field: string, message: string): void => {
                emitEvent({ field, key, message, type: 'invalid' });
                engine.announce(message, 'assertive');
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* Sessions                                                                                                                 */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const newSession = (key: DataGridKey): Session => ({ checking: false, drafts: new Map(), item: itemOf(key), key, token: 0 });

            const startRow = (key: DataGridKey, field: string, originalEvent?: Event): boolean => {
                const id = normalizeKey(key);
                if (rows.has(id)) return true;
                rows.set(id, newSession(key));
                publishKeys();
                state.editing = { field, key, mode: 'row', revision: ++revision, typed: false };
                emitEvent({ field, key, mode: 'row', type: 'start' });
                makeRowEvent('rowEditInit', key, originalEvent);
                engine.events.emit('editingKeysChange', { ...state.keys });
                return true;
            };

            const makeRowEvent = (name: 'rowEditInit' | 'rowEditSave' | 'rowEditCancel', key: DataGridKey, originalEvent?: Event, extra?: { changes?: readonly DataGridCellChange[]; newData?: unknown }): DataGridRowEditEvent => {
                let prevented = false;
                const event: DataGridRowEditEvent = {
                    ...(extra?.changes ? { changes: extra.changes } : {}),
                    data: itemOf(key),
                    get defaultPrevented() {
                        return prevented;
                    },
                    index: rowIndexOf(key),
                    key,
                    ...(extra && 'newData' in extra ? { newData: extra.newData } : {}),
                    ...(originalEvent ? { originalEvent } : {}),
                    preventDefault() {
                        prevented = true;
                    }
                };
                engine.events.emit(name, event);
                return event;
            };

            const startCell = (key: DataGridKey, field: string, text: string | undefined, originalEvent?: Event): boolean => {
                if (cell) {
                    if (normalizeKey(cell.key) === normalizeKey(key) && cell.field === field) return true;
                    // Opening another cell commits the open one; a refused value keeps it open.
                    const done = commitCell({ type: 'outside' });
                    if (done !== true) return false;
                }
                cell = { ...newSession(key), field, typed: text !== undefined, ...(text !== undefined ? { text } : {}) };
                cell.drafts.set(field, { error: null, value: undefined });
                if (text !== undefined) {
                    const reading = read(key, field, text);
                    cell.drafts.set(field, reading.ok === false ? { error: reading.message, text, value: undefined } : { error: null, value: reading.value });
                }
                publishEditing();
                emitEvent({ field, key, mode: 'cell', type: 'start' });
                const event = { field, key, rowIndex: rowIndexOf(key), ...(originalEvent ? { originalEvent } : {}) };
                engine.events.emit('cellEditInit', event);
                return true;
            };

            const closeCell = (): void => {
                cell = null;
                publishEditing();
                bump();
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* Drafts                                                                                                                   */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const draftTarget = (field: string, key?: DataGridKey): { draft: Draft | undefined; session: Session } | null => {
                const session = sessionOf(key);
                if (!session) return null;
                return { draft: session.drafts.get(field), session };
            };

            const setDraft = (field: string, value: unknown, key?: DataGridKey): string | null => {
                const target = draftTarget(field, key);
                if (!target) return null;
                const result = normalize(target.session.key, field, value);
                target.session.token++;
                if (result.ok === false) {
                    target.session.drafts.set(field, { error: result.message, ...(typeof value === 'string' ? { text: value } : {}), value: undefined });
                    bump();
                    return result.message;
                }
                target.session.drafts.set(field, { error: null, value: result.value });
                bump();
                return null;
            };

            const setDraftText = (field: string, text: string, key?: DataGridKey): string | null => {
                const target = draftTarget(field, key);
                if (!target) return null;
                const reading = read(target.session.key, field, text);
                target.session.token++;
                if (reading.ok === false) {
                    target.session.drafts.set(field, { error: reading.message, text, value: undefined });
                    bump();
                    return reading.message;
                }
                target.session.drafts.set(field, { error: null, value: reading.value });
                bump();
                return null;
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* Commit                                                                                                                   */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const completeEvent = (key: DataGridKey, field: string, newValue: unknown, changes: readonly DataGridCellChange[], type: DataGridCellEditCompleteEvent['type'], originalEvent?: Event): DataGridCellEditCompleteEvent => {
                const rowData = itemOf(key);
                let prevented = false;
                return {
                    changes,
                    get defaultPrevented() {
                        return prevented;
                    },
                    field,
                    key,
                    newRowData: changes.length
                        ? applyChangesToRow(
                              rowData,
                              makeChangeList(changes, (f) => engine.getColumnDef(f))
                          )
                        : rowData,
                    newValue,
                    ...(originalEvent ? { originalEvent } : {}),
                    preventDefault() {
                        prevented = true;
                    },
                    rowData,
                    rowIndex: rowIndexOf(key),
                    type,
                    value: oldValueOf(key, field)
                };
            };

            const finishCell = (session: CellSession, field: string, value: unknown, extra: DataGridCellChange[], options: CommitOptions): boolean => {
                const key = session.key;
                const oldValue = oldValueOf(key, field);
                const changes: DataGridCellChange[] = [];
                if (!deepEqual(oldValue, value)) changes.push({ field, key, oldValue, value });
                for (const change of extra) changes.push(change);
                const event = completeEvent(key, field, value, changes, options.type ?? 'outside', options.originalEvent);
                engine.events.emit('cellEditComplete', event);
                if (event.defaultPrevented) return false;
                closeCell();
                emitEvent({
                    changes,
                    get defaultPrevented() {
                        return false;
                    },
                    field,
                    key,
                    mode: 'cell',
                    preventDefault() {
                        /* the complete event is the one that can be prevented */
                    },
                    type: 'commit'
                });
                emitCellChanges(engine, changes, 'edit');
                if (changes.length) engine.announce(fillText(engine.localeText().cellEdited, { field: engine.titleOf(field), position: rowIndexOf(key) + 1 + engine.options.headerRows }));
                return true;
            };

            /** The other editable cells of a range a Ctrl+Enter commit writes the same value into. */
            const rangeExtras = (session: CellSession, field: string, value: unknown, cells: ReadonlyArray<DataGridCellAddress>): DataGridCellChange[] => {
                const extra: DataGridCellChange[] = [];
                for (const target of cells) {
                    if (normalizeKey(target.key) === normalizeKey(session.key) && target.field === field) continue;
                    if (!isEditable(target.field, target.key)) continue;
                    const checked = normalize(target.key, target.field, value);
                    if (!checked.ok) continue;
                    const refused = runValidate(checked.value, target.key, target.field);
                    if (refused !== null) continue;
                    const oldValue = oldValueOf(target.key, target.field);
                    if (!deepEqual(oldValue, checked.value)) extra.push({ field: target.field, key: target.key, oldValue, value: checked.value });
                }
                return extra;
            };

            function commitCell(options: CommitOptions): boolean | Promise<boolean> {
                const session = cell;
                if (!session) return false;
                if (options.key !== undefined && normalizeKey(options.key) !== normalizeKey(session.key)) return false;
                const field = session.field;
                const key = session.key;
                let value: unknown;
                const draft = session.drafts.get(field);
                if (options.value !== undefined) {
                    const result = normalize(key, field, options.value);
                    if (result.ok === false) {
                        session.drafts.set(field, { error: result.message, value: undefined });
                        bump();
                        fail(key, field, result.message);
                        return false;
                    }
                    value = result.value;
                } else if (draft && draft.error) {
                    fail(key, field, draft.error);
                    return false;
                } else if (draft && draft.value !== undefined) value = draft.value;
                else value = oldValueOf(key, field);
                const verdict = runValidate(value, key, field);
                const done = (message: string | null): boolean => {
                    if (message) {
                        session.drafts.set(field, { error: message, value });
                        bump();
                        fail(key, field, message);
                        return false;
                    }
                    const extra = options.fill ? rangeExtras(session, field, value, options.fill) : [];
                    return finishCell(session, field, value, extra, options);
                };
                if (isThenable(verdict)) {
                    const token = ++session.token;
                    session.checking = true;
                    bump();
                    // The original says it once, politely, while a check on a server runs.
                    engine.announce(engine.localeText().validating);
                    return Promise.resolve(verdict).then(
                        (message) => {
                            if (cell !== session || session.token !== token) return false;
                            session.checking = false;
                            return done(message);
                        },
                        () => {
                            if (cell !== session || session.token !== token) return false;
                            session.checking = false;
                            return done(messages().invalidValue);
                        }
                    );
                }
                session.drafts.set(field, { error: null, value });
                return done(verdict);
            }

            const saveRow = (key: DataGridKey, originalEvent?: Event): boolean | Promise<boolean> => {
                const id = normalizeKey(key);
                const session = rows.get(id);
                if (!session) return false;
                const errors = new Map<string, string>();
                const pending: Array<Promise<void>> = [];
                const values = new Map<string, unknown>();
                for (const [field, draft] of session.drafts) {
                    if (draft.error) {
                        errors.set(field, draft.error);
                        continue;
                    }
                    if (draft.value === undefined) continue;
                    values.set(field, draft.value);
                    const verdict = runValidate(draft.value, key, field);
                    if (isThenable(verdict)) {
                        pending.push(
                            Promise.resolve(verdict).then(
                                (message) => {
                                    if (message) errors.set(field, message);
                                },
                                () => void errors.set(field, messages().invalidValue)
                            )
                        );
                    } else if (verdict) errors.set(field, verdict);
                }
                const finish = (): boolean => {
                    if (rows.get(id) !== session) return false;
                    session.checking = false;
                    const changes: DataGridCellChange[] = [];
                    for (const [field, value] of values) {
                        if (errors.has(field)) continue;
                        const oldValue = oldValueOf(key, field);
                        if (!deepEqual(oldValue, value)) changes.push({ field, key, oldValue, value });
                    }
                    const row = itemOf(key);
                    if (errors.size === 0 && opts.validateRow && changes.length) {
                        const draftRow = applyChangesToRow(
                            row,
                            makeChangeList(changes, (f) => engine.getColumnDef(f))
                        );
                        let result: unknown;
                        try {
                            result = opts.validateRow(draftRow as Record<string, unknown>, row);
                        } catch (error) {
                            engine.reportProblem('editing', 'the validateRow function threw, so the row was refused', error);
                            result = { [changes[0]?.field ?? '']: messages().invalidValue };
                        }
                        if (isThenable(result)) {
                            engine.reportProblem('editing', 'validateRow is synchronous: a function that returns a promise refuses the save');
                            errors.set(changes[0]?.field ?? '', messages().invalidValue);
                        } else if (result) for (const [field, message] of Object.entries(result as Record<string, string>)) errors.set(field, message);
                    }
                    if (errors.size > 0) {
                        for (const [field, message] of errors) {
                            const draft = session.drafts.get(field);
                            session.drafts.set(field, { error: message, ...(draft?.text !== undefined ? { text: draft.text } : {}), value: draft?.value });
                        }
                        bump();
                        const first = [...errors.entries()][0] as [string, string];
                        fail(key, first[0], first[1]);
                        return false;
                    }
                    const list = makeChangeList(changes, (f) => engine.getColumnDef(f));
                    const event = makeRowEvent('rowEditSave', key, originalEvent, { changes: list, newData: changes.length ? applyChangesToRow(row, list) : row });
                    if (event.defaultPrevented) return false;
                    rows.delete(id);
                    publishKeys();
                    if (state.editing && normalizeKey(state.editing.key) === id) state.editing = null;
                    emitEvent({ changes: list, defaultPrevented: false, field: changes[0]?.field ?? '', key, mode: 'row', preventDefault: () => undefined, type: 'commit' });
                    emitCellChanges(engine, list, 'edit');
                    engine.events.emit('editingKeysChange', { ...state.keys });
                    bump();
                    if (changes.length) engine.announce(fillText(engine.localeText().cellEdited, { field: engine.titleOf(changes[0]?.field ?? ''), position: rowIndexOf(key) + 1 + engine.options.headerRows }));
                    return true;
                };
                if (pending.length) {
                    const token = ++session.token;
                    session.checking = true;
                    bump();
                    return Promise.all(pending).then(() => (session.token === token ? finish() : false));
                }
                return finish();
            };

            const commit = (options: CommitOptions): boolean | Promise<boolean> => {
                const key = options.key;
                if (key !== undefined && rows.has(normalizeKey(key))) return saveRow(key, options.originalEvent);
                if (cell) return commitCell(options);
                if (key === undefined && rows.size === 1) return saveRow([...rows.values()][0]?.key as DataGridKey, options.originalEvent);
                return false;
            };

            const cancel = (key?: DataGridKey, originalEvent?: Event): void => {
                if (key !== undefined && rows.has(normalizeKey(key))) {
                    cancelRow(key, originalEvent);
                    return;
                }
                if (cell && (key === undefined || normalizeKey(key) === normalizeKey(cell.key))) {
                    const session = cell;
                    const field = session.field;
                    const event = completeEvent(session.key, field, oldValueOf(session.key, field), [], 'escape', originalEvent);
                    closeCell();
                    emitEvent({ field, key: session.key, mode: 'cell', type: 'cancel' });
                    engine.events.emit('cellEditCancel', event);
                    return;
                }
                if (key === undefined && rows.size === 1) cancelRow([...rows.values()][0]?.key as DataGridKey, originalEvent);
            };

            const cancelRow = (key: DataGridKey, originalEvent?: Event): void => {
                const id = normalizeKey(key);
                if (!rows.delete(id)) return;
                publishKeys();
                if (state.editing && normalizeKey(state.editing.key) === id) state.editing = null;
                emitEvent({ field: '', key, mode: 'row', type: 'cancel' });
                makeRowEvent('rowEditCancel', key, originalEvent);
                engine.events.emit('editingKeysChange', { ...state.keys });
                bump();
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* Block writes: paste, fill, clear, replace                                                                                  */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            interface BlockCell {
                readonly field: string;
                readonly key: DataGridKey;
                /** Typed text or a value. */
                readonly input: unknown;
                readonly typed: boolean;
            }

            /** Writes a list of cells as one change list. Cells that are not editable are skipped, unreadable or refused values rejected. */
            const writeBlock = (list: readonly BlockCell[], origin: DataGridEditOrigin, label: 'cellsPasted' | 'cellsFilled' | 'cellsCleared', clipped = 0): DataGridBlockResult => {
                const result: DataGridBlockResult = { applied: 0, rejected: 0, skipped: 0, ...(clipped ? { clipped } : {}) };
                const changes: DataGridCellChange[] = [];
                const late: Array<{ cell: BlockCell; value: unknown; verdict: PromiseLike<string | null> }> = [];
                const seen = new Map<string, DataGridCellChange>();
                for (const item of list) {
                    if (!isEditable(item.field, item.key)) {
                        result.skipped++;
                        continue;
                    }
                    const checked = item.typed && typeof item.input === 'string' ? read(item.key, item.field, item.input) : normalize(item.key, item.field, item.input);
                    if (!checked.ok) {
                        result.rejected++;
                        continue;
                    }
                    const verdict = runValidate(checked.value, item.key, item.field);
                    if (isThenable(verdict)) late.push({ cell: item, value: checked.value, verdict });
                    else if (verdict) {
                        result.rejected++;
                        continue;
                    }
                    result.applied++;
                    const id = `${typeof item.key}:${String(item.key)}\u0000${item.field}`;
                    const before = seen.get(id);
                    const oldValue = before ? before.oldValue : oldValueOf(item.key, item.field);
                    const change: DataGridCellChange = { field: item.field, key: item.key, oldValue, value: checked.value };
                    if (before) changes.splice(changes.indexOf(before), 1);
                    seen.set(id, change);
                    changes.push(change);
                }
                const effective = changes.filter((change) => !deepEqual(change.oldValue, change.value));
                if (effective.length) emitCellChanges(engine, effective, origin);
                const locale = engine.getLocale();
                const text = engine.localeText();
                const counted = origin === 'paste' || origin === 'fill' || origin === 'replace' ? label : label;
                let message = countText(text[counted], result.applied, locale);
                if (result.rejected + result.skipped > 0 && text.cellsSkipped) message += `, ${countText(text.cellsSkipped, result.rejected + result.skipped, locale)}`;
                // Find and replace says nothing in the original: its own demo prints "Replaced 340." in a text and the live region stays empty.
                if (origin !== 'replace' && result.applied + result.rejected + result.skipped > 0) engine.announce(message);
                if (late.length) {
                    void Promise.all(
                        late.map(({ verdict }) =>
                            Promise.resolve(verdict).then(
                                (message2) => message2,
                                () => messages().invalidValue
                            )
                        )
                    ).then((verdicts) => {
                        const refused: DataGridRefusedCell[] = [];
                        verdicts.forEach((message2, index) => {
                            const item = late[index] as (typeof late)[number];
                            if (message2) refused.push({ field: item.cell.field, key: item.cell.key, message: message2, rowIndex: rowIndexOf(item.cell.key), value: item.value });
                        });
                        engine.events.emit('cellsRefused', { cells: refused });
                        if (refused.length && text.cellsRefused) engine.announce(countText(text.cellsRefused, refused.length, locale));
                    });
                }
                return result;
            };

            /** The rows a paste can land on, from a target: the view's data rows, or the pinned rows of a pinned target. */
            const targetRows = (target: { key: DataGridKey; pinned?: 'start' | 'end' | undefined }): DataGridKey[] => {
                if (target.pinned) {
                    const frozen = engine.use('frozen');
                    const list = target.pinned === 'start' ? (frozen?.getFrozen() ?? []) : (frozen?.getFrozenBottom() ?? []);
                    const at = list.findIndex((key) => normalizeKey(key) === normalizeKey(target.key));
                    return at < 0 ? [] : [...list.slice(at)];
                }
                const start = engine.getViewIndexOfKey(target.key);
                if (start < 0) return [];
                const out: DataGridKey[] = [];
                for (let i = start; i < engine.getRowCount(); i++) if (engine.getRowKind(i) === 'data') out.push(engine.getKey(i));
                return out;
            };

            const paste: DataGridEditingApi['paste'] = (target, text, values) => {
                let block: string[][] = text.map((row) => [...row]);
                let valueBlock = values?.map((row) => [...row]);
                const columns = engine.columns.visible();
                const startColumn = columns.indexOf(target.field);
                // A block shorter than the range selected last is repeated to fill the range.
                const range = lastSelectedRange(engine);
                if (range && block.length > 0 && startColumn >= 0) {
                    const startRow = engine.getViewIndexOfKey(target.key);
                    const height = range.rowEnd - range.rowStart + 1;
                    const width = range.colEnd - range.colStart + 1;
                    const blockWidth = Math.max(...block.map((row) => row.length));
                    if (range.rowStart === startRow && range.colStart === startColumn && (height > block.length || width > blockWidth)) {
                        const rowsOut: string[][] = [];
                        const valuesOut: unknown[][] = [];
                        for (let r = 0; r < Math.max(height, block.length); r++) {
                            const source = block[r % block.length] as string[];
                            const row: string[] = [];
                            const valueRow: unknown[] = [];
                            for (let c = 0; c < Math.max(width, blockWidth); c++) {
                                row.push(source[c % Math.max(1, source.length)] ?? '');
                                if (valueBlock) valueRow.push((valueBlock[r % block.length] ?? [])[c % Math.max(1, blockWidth)]);
                            }
                            rowsOut.push(row);
                            valuesOut.push(valueRow);
                        }
                        block = rowsOut;
                        if (valueBlock) valueBlock = valuesOut;
                    }
                }
                const available = targetRows(target);
                const inside = block.slice(0, available.length);
                const beyond = block.slice(available.length);
                let prevented = false;
                const event: DataGridPasteEvent = {
                    get defaultPrevented() {
                        return prevented;
                    },
                    preventDefault() {
                        prevented = true;
                    },
                    rows: block,
                    rowsBeyond: beyond,
                    target: { field: target.field, ...(target.pinned ? { pinned: target.pinned } : {}), rowKey: target.key },
                    ...(valueBlock ? { values: valueBlock } : {})
                };
                engine.events.emit('cellsPaste', event);
                if (prevented) return { applied: 0, rejected: 0, skipped: 0 };
                if (startColumn < 0) return { applied: 0, rejected: 0, skipped: 0 };
                const cells: BlockCell[] = [];
                let clipped = beyond.reduce((sum, row) => sum + row.length, 0);
                inside.forEach((row, r) => {
                    const key = available[r] as DataGridKey;
                    row.forEach((cellText, c) => {
                        const field = columns[startColumn + c];
                        if (field === undefined) {
                            clipped++;
                            return;
                        }
                        const given = valueBlock?.[r]?.[c];
                        cells.push(given !== undefined ? { field, input: given, key, typed: false } : { field, input: cellText, key, typed: true });
                    });
                });
                return writeBlock(cells, 'paste', 'cellsPasted', clipped);
            };

            const fill: DataGridEditingApi['fill'] = (source, targets) => {
                const sourceValue = engine.getValueOfKey(source.key, source.field);
                const cells: BlockCell[] = targets.map((target) => ({ field: target.field, input: 'value' in target ? target.value : sourceValue, key: target.key, typed: false }));
                return writeBlock(cells, 'fill', 'cellsFilled');
            };

            const clear: DataGridEditingApi['clear'] = (list) => {
                let cells = list;
                if (!cells) {
                    const range = lastSelectedRange(engine);
                    cells = range ? cellsOfRange(engine, range).flat() : [];
                }
                return writeBlock(
                    cells.map((c) => ({ field: c.field, input: null, key: c.key, typed: false })),
                    'fill',
                    'cellsCleared'
                );
            };

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* Data replaced                                                                                                            */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const stopData = engine.onDataReplaced(() => {
                const mode = opts.editOnDataChange ?? 'keep';
                if (cell) {
                    const session = cell;
                    const item = itemOf(session.key);
                    if (engine.rowOfKey(session.key) < 0) cancel(session.key);
                    else if (item !== session.item) {
                        session.item = item;
                        if (mode === 'commit') void commit({ key: session.key, type: 'outside' });
                        else if (mode === 'cancel') cancel(session.key);
                    }
                }
                for (const session of [...rows.values()]) {
                    const item = itemOf(session.key);
                    if (engine.rowOfKey(session.key) < 0) cancelRow(session.key);
                    else if (item !== session.item) {
                        session.item = item;
                        if (mode === 'commit') void saveRow(session.key);
                        else if (mode === 'cancel') cancelRow(session.key);
                    }
                }
            });
            context.onUnmounted(stopData);

            /* ------------------------------------------------------------------------------------------------------------------------ */
            /* The API                                                                                                                  */
            /* ------------------------------------------------------------------------------------------------------------------------ */

            const api: DataGridEditingApi = {
                cancelEdit: cancel,
                commitEdit(value, key, fill, originalEvent) {
                    const range = Array.isArray(fill) ? (fill as ReadonlyArray<DataGridCellAddress>) : undefined;
                    const event = !range && fill && typeof fill === 'object' ? (fill as Event) : originalEvent;
                    const result = commit({ ...(range ? { fill: range } : {}), key, originalEvent: event, type: 'outside', value });
                    return result instanceof Promise ? false : result;
                },
                commitEditWith(commitOptions) {
                    return commit({
                        ...(commitOptions.fill ? { fill: commitOptions.fill } : {}),
                        key: commitOptions.key,
                        originalEvent: commitOptions.originalEvent,
                        type: commitOptions.type ?? 'outside',
                        value: commitOptions.value
                    });
                },
                commitEditAsync(value, key, originalEvent) {
                    return Promise.resolve(commit({ key, originalEvent, type: 'outside', value }));
                },
                configure(next) {
                    const before = opts.editingKeys;
                    Object.assign(opts, next);
                    if (next.editingKeys !== undefined && next.editingKeys !== before) api.setEditingKeys(next.editingKeys);
                    if (next.mode === undefined && 'mode' in next) opts.mode = undefined;
                    bump();
                },
                clear,
                fill,
                getDraft(field, key) {
                    return draftTarget(field, key)?.draft?.value;
                },
                getEditing: () => state.editing,
                getEditingKeys: () => [...rows.values()].map((session) => session.key),
                getEditorKind(field): DataGridEditorKind {
                    const type = dataTypeOf(field);
                    return type === 'boolean' ? 'checkbox' : type === 'number' || type === 'bigint' ? 'number' : type === 'date' ? 'date' : 'text';
                },
                getError(field, key) {
                    return draftTarget(field, key)?.draft?.error ?? null;
                },
                getErrors(key) {
                    const session = sessionOf(key);
                    const out: Record<string, string> = {};
                    if (session) for (const [field, draft] of session.drafts) if (draft.error) out[field] = draft.error;
                    return out;
                },
                getOptions: () => opts,
                isChecking: (key) => sessionOf(key)?.checking ?? false,
                isEditable,
                isEditing: (key) => rows.has(normalizeKey(key)) || (cell !== null && normalizeKey(cell.key) === normalizeKey(key)),
                opensOn(kind: DataGridEditTrigger) {
                    if (!opts.mode) return false;
                    if (kind === 'key') return true;
                    return (opts.trigger ?? 'click') === kind;
                },
                paste,
                setDraft,
                setDraftText,
                setValues(cells, origin = 'api') {
                    return writeBlock(
                        cells.map((c) => ({ field: c.field, input: c.value, key: c.key, typed: c.typed === true })),
                        origin,
                        origin === 'paste' ? 'cellsPasted' : 'cellsFilled'
                    );
                },
                setEditingKeys(next) {
                    const wanted = new Map<DataGridKey, DataGridKey>();
                    const list: readonly DataGridKey[] = Array.isArray(next)
                        ? (next as DataGridKey[])
                        : Object.entries(next as DataGridEditingKeys)
                              .filter(([, on]) => on)
                              .map(([text]) => {
                                  if (engine.rowOfKey(text) >= 0) return text;
                                  const numeric = Number(text);
                                  return text.trim() !== '' && Number.isFinite(numeric) && engine.rowOfKey(numeric) >= 0 ? numeric : text;
                              });
                    for (const key of list) wanted.set(normalizeKey(key), key);
                    let changed = false;
                    for (const id of [...rows.keys()]) {
                        if (!wanted.has(id)) {
                            rows.delete(id);
                            changed = true;
                        }
                    }
                    for (const [id, key] of wanted) {
                        if (!rows.has(id)) {
                            rows.set(id, newSession(key));
                            changed = true;
                        }
                    }
                    if (changed) {
                        publishKeys();
                        bump();
                    }
                },
                setValue(key, field, value, origin = 'api') {
                    if (!isEditable(field, key)) return { changes: [], error: null };
                    const checked = normalize(key, field, value);
                    if (checked.ok === false) return { changes: [], error: checked.message };
                    const oldValue = oldValueOf(key, field);
                    if (deepEqual(oldValue, checked.value)) return { changes: [], error: null };
                    const verdict = runValidate(checked.value, key, field);
                    const change: DataGridCellChange = { field, key, oldValue, value: checked.value };
                    if (isThenable(verdict)) {
                        void Promise.resolve(verdict).then((message) => {
                            if (message) fail(key, field, message);
                            else emitCellChanges(engine, [change], origin);
                        });
                        return { changes: [], error: null, pending: true };
                    }
                    if (verdict) return { changes: [], error: verdict };
                    emitCellChanges(engine, [change], origin);
                    return { changes: [change], error: null };
                },
                startEdit(key, field, startOptions = {}) {
                    const mode = startOptions.mode ?? opts.mode;
                    if (!opts.mode || !mode) return false;
                    if (engine.rowOfKey(key) < 0 || !isEditable(field, key)) return false;
                    if (mode === 'row') return startRow(key, field, startOptions.originalEvent);
                    return startCell(key, field, startOptions.text, startOptions.originalEvent);
                },
                subscribe(listener) {
                    listeners.add(listener);
                    return () => listeners.delete(listener);
                }
            };

            context.registerCommand(
                'editing.start',
                ({ args, cell: active }) => {
                    const key = (args?.['key'] as DataGridKey | undefined) ?? active?.key;
                    const field = (args?.['field'] as string | undefined) ?? active?.field;
                    if (key === undefined || field === undefined) return false;
                    const mode = args?.['mode'] === 'row' ? 'row' : undefined;
                    return api.startEdit(key, field, mode ? { mode } : {});
                },
                { args: { 'field?': 'string: the column field', 'key?': 'key: the row key', 'mode?': "string: 'cell' or 'row'" }, description: 'Open the active cell, or the given one, for editing.' }
            );
            context.registerCommand('editing.commit', ({ args }) => api.commitEdit(args?.['value'], args?.['key'] as DataGridKey | undefined), {
                args: { 'key?': 'key: the row key of a row edit', 'value?': 'value: the value to commit in place of the draft' },
                description: 'Validate and commit the open edit.'
            });
            context.registerCommand('editing.cancel', ({ args }) => api.cancelEdit(args?.['key'] as DataGridKey | undefined), {
                args: { 'key?': 'key: the row key of a row edit' },
                description: 'Close the open edit without writing.'
            });
            context.registerCommand(
                'editing.clear',
                ({ args }) => {
                    const result = api.clear(args?.['cells'] as DataGridCellAddress[] | undefined);
                    return result.applied > 0;
                },
                {
                    args: { 'cells?': 'array: the cells to clear, the selected range when omitted' },
                    description: 'Clear the editable cells of the selected range as one change.'
                }
            );
            context.onUnmounted(() => {
                cell = null;
                rows.clear();
                listeners.clear();
            });
            return api;
        },
        {
            contributes: {
                commands: ['editing.start', 'editing.commit', 'editing.cancel', 'editing.clear'],
                keymap: { body: { Backspace: 'editing.clear', Delete: 'editing.clear', Enter: 'editing.start', F2: 'editing.start' } }
            },
            modes: ['client', 'server', 'infinite']
        }
    );
    return options ? withPluginOptions(plugin, options) : plugin;
}
