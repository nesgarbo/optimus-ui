import { signal } from '@angular/core';
import type { DataGridHistoryState } from '@openng/optimus-ui/types/datagrid';
import { DataGridHistory as CoreDataGridHistory } from './core/history';

/** The steps of a history: `state()` is a signal that reads again each time a step is made, undone or redone. */
export type DataGridHistorySignal = (() => DataGridHistoryState) & DataGridHistoryState;

/**
 * A history shared by several grids: give the same one to each root as `[history]`. An edit in any grid, and a change of the sort, the filters, the
 * column layout or the grouping, is a step; `undo()` and `redo()` take back the last step in whichever grid it happened.
 *
 * `state()` is a signal with the number of steps to undo and to redo, so a button can disable itself from a template.
 *
 * @group Services
 */
export class DataGridHistory extends CoreDataGridHistory {
    readonly #counts = signal<DataGridHistoryState>({ redo: 0, undo: 0 });
    readonly #read: DataGridHistorySignal;

    constructor() {
        super();
        this.subscribe(() => this.#counts.set(super.state));
        const read = (() => this.#counts()) as DataGridHistorySignal;
        Object.defineProperties(read, { redo: { get: () => this.#counts().redo }, undo: { get: () => this.#counts().undo } });
        this.#read = read;
    }

    /** The number of steps to undo and to redo, as a signal. */
    override get state(): DataGridHistorySignal {
        return this.#read;
    }
}
