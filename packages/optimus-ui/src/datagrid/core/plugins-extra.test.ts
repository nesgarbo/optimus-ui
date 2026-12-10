import { describe, expect, it, vi } from 'vitest';
import { createDataGridEngine } from './engine';
import { rowCommandsPlugin } from './row-commands';
import { parseGridState, resolveStateStorage, serializeGridState, statePlugin } from './state';
import { revealTruncatedPlugin, tooltipPlugin } from './ui-plugins';
import { makeProducts, type Product } from './testing';

class MemoryStorage {
    readonly map = new Map<string, string>();
    get = (key: string) => this.map.get(key) ?? null;
    set = (key: string, value: string) => void this.map.set(key, value);
    remove = (key: string) => void this.map.delete(key);
}

function grid(plugins: never[], extra: Record<string, unknown> = {}) {
    const engine = createDataGridEngine<Product>({ data: makeProducts(6), dataKey: 'id', selectionMode: 'multiple', plugins, ...extra } as never);
    ['id', 'name', 'price'].forEach((field, i) => engine.registerColumn({ field, dataType: field === 'name' ? 'string' : 'number' }, i));
    engine.ready();
    return engine;
}

describe('row commands', () => {
    it('insertRow emits rowsAdd with the new array and never changes the data', () => {
        const engine = grid([rowCommandsPlugin()] as never);
        const seen: any[] = [];
        engine.events.on('rowsAdd', (e) => seen.push(e));
        engine.use('rowCommands')!.setNewRow(() => ({ id: 100 }));
        engine.focusCell(3, 'name');
        expect(engine.use('rowCommands')!.insertRow()).toBe(true);
        expect(seen[0]).toMatchObject({ index: 3, origin: 'insert', rows: [{ id: 100 }] });
        expect(seen[0].value.map((r: Product) => r.id)).toEqual([1, 2, 3, 100, 4, 5, 6]);
        expect(engine.getRowCount()).toBe(6);
        engine.use('rowCommands')!.insertRow('before', 1);
        expect(seen[1].index).toBe(0);
    });

    it('insertRow with no row at all adds at the end', () => {
        const engine = grid([rowCommandsPlugin()] as never);
        const seen: any[] = [];
        engine.events.on('rowsAdd', (e) => seen.push(e));
        engine.use('rowCommands')!.insertRow();
        expect(seen[0].index).toBe(6);
        expect(seen[0].rows).toEqual([{}]);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Inserted row 7']);
    });

    it('duplicateRows copies the given or the selected rows after the last of them', () => {
        const engine = grid([rowCommandsPlugin()] as never);
        const seen: any[] = [];
        engine.events.on('rowsAdd', (e) => seen.push(e));
        engine.use('rowCommands')!.duplicateRows([2, 4]);
        expect(seen[0]).toMatchObject({ index: 4, origin: 'duplicate' });
        expect(seen[0].rows).toEqual([expect.objectContaining({ id: 2 }), expect.objectContaining({ id: 4 })]);
        expect(seen[0].rows[0]).not.toBe(engine.getRowData(2));
        engine.selectFromClick(5, 'id');
        engine.use('rowCommands')!.duplicateRows();
        expect(seen[1].index).toBe(5);
        expect(engine.use('rowCommands')!.duplicateRows([999])).toBe(false);
    });

    it('removeRows emits rowsRemove with the rows, the keys and the data without them', () => {
        const engine = grid([rowCommandsPlugin()] as never);
        const seen: any[] = [];
        engine.events.on('rowsRemove', (e) => seen.push(e));
        engine.selectFromClick(2, 'id');
        engine.selectFromClick(3, 'id');
        expect(engine.use('rowCommands')!.removeRows()).toBe(true);
        expect(seen[0].keys.sort()).toEqual([2, 3]);
        expect(seen[0].value.map((r: Product) => r.id)).toEqual([1, 4, 5, 6]);
        expect(seen[0].rows.map((r: Product) => r.id)).toEqual([2, 3]);
        expect(engine.use('rowCommands')!.removeRows([99])).toBe(false);
        expect(engine.drainAnnouncements().map((a) => a.text)).toEqual(['Removed 2 rows']);
    });

    it('the Insert and Delete keys run the commands in the body', () => {
        const engine = grid([rowCommandsPlugin()] as never);
        const added = vi.fn();
        const removed = vi.fn();
        engine.events.on('rowsAdd', added);
        engine.events.on('rowsRemove', removed);
        engine.focusCell(2, 'id');
        expect(engine.handleKey({ altKey: false, ctrlKey: false, key: 'Insert', metaKey: false, shiftKey: false })).toMatchObject({ command: 'rowCommands.insert', handled: true });
        expect(engine.handleKey({ altKey: false, ctrlKey: false, key: 'Delete', metaKey: false, shiftKey: false })).toMatchObject({ command: 'rowCommands.remove' });
        expect(added).toHaveBeenCalledTimes(1);
        expect(removed).toHaveBeenCalledTimes(1);
        expect(engine.listCommands().map((c) => c.id)).toEqual(['rowCommands.insert', 'rowCommands.duplicate', 'rowCommands.remove']);
    });

    it('executeCommand takes arguments', () => {
        const engine = grid([rowCommandsPlugin()] as never);
        const seen: any[] = [];
        engine.events.on('rowsRemove', (e) => seen.push(e));
        expect(engine.executeCommand('rowCommands.remove', { keys: [1] })).toBe(true);
        expect(seen[0].keys).toEqual([1]);
    });
});

describe('tooltip and reveal truncated', () => {
    it('gives the description of a column and the tooltip of a cell', () => {
        const engine = grid([tooltipPlugin(), revealTruncatedPlugin()] as never);
        engine.registerColumn({ field: 'price', description: 'Price in euros', tooltip: (row, value) => ((value as number) > 50 ? `${(row as Product).name} costs ${value}` : null) });
        const api = engine.use('tooltip')!;
        expect(api.getColumnDescription('price')).toBe('Price in euros');
        expect(api.getColumnDescription('name')).toBeNull();
        const slot = [...Array(6).keys()].find((i) => (engine.getValueOfRow(i, 'price') as number) > 50)!;
        expect(api.getCellTooltip(slot + 1, 'price')).toContain('costs');
        const low = [...Array(6).keys()].find((i) => (engine.getValueOfRow(i, 'price') as number) <= 50);
        if (low !== undefined) expect(api.getCellTooltip(low + 1, 'price')).toBeNull();
        expect(api.getCellTooltip(999, 'price')).toBeNull();
        expect(engine.use('revealTruncated')!.getFullText(1, 'name')).toBe('Bracelet');
        expect(engine.use('revealTruncated')!.getFullText(999, 'name')).toBe('');
    });

    it('a tooltip function that throws gives no tooltip and is reported once', () => {
        const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const engine = grid([tooltipPlugin()] as never);
        engine.registerColumn({
            field: 'price',
            tooltip: () => {
                throw new Error('x');
            }
        });
        expect(engine.use('tooltip')!.getCellTooltip(1, 'price')).toBeNull();
        engine.use('tooltip')!.getCellTooltip(2, 'price');
        expect(spy).toHaveBeenCalledTimes(1);
        spy.mockRestore();
    });
});

describe('state persistence', () => {
    it('getState and applyState round trip sort, filters, columns, density and selection', () => {
        const engine = grid([]);
        engine.setSort([{ field: 'price', order: -1 }]);
        engine.setFilters({ name: 'b' });
        engine.columns.setWidth('name', 321);
        engine.setDensity('compact');
        engine.selectFromClick(2, 'id');
        const snapshot = engine.getState();
        expect(snapshot).toMatchObject({ density: 'compact', filters: { name: 'b' }, sort: [{ field: 'price', order: -1 }], version: 2 });
        expect(snapshot.selection).toEqual({ all: false, keys: [2], ranges: [] });
        const other = grid([]);
        other.applyState(JSON.parse(serializeGridState(snapshot)));
        expect(other.getSort()).toEqual([{ field: 'price', order: -1 }]);
        expect(other.getFilters()).toEqual({ name: 'b' });
        expect(other.columns.get('name')?.width).toBe(321);
        expect(other.getDensity()).toBe('compact');
        expect(other.isSelected(2)).toBe(true);
    });

    it('serializes bigint keys as text and reads only snapshots of this version', () => {
        expect(serializeGridState({ selection: { all: false, keys: [2n ** 60n], ranges: [] }, version: 2 })).toContain('"1152921504606846976"');
        expect(parseGridState('{"version":2,"sort":[]}')).toEqual({ sort: [], version: 2 });
        expect(parseGridState('{"version":1}')).toBeNull();
        expect(parseGridState('not json')).toBeNull();
        expect(parseGridState(null)).toBeNull();
    });

    it('the state plugin writes the state to the storage once changes settle and restores it in a new grid', () => {
        vi.useFakeTimers();
        try {
            const storage = new MemoryStorage();
            const engine = grid([statePlugin({ stateKey: 'orders', stateStorage: storage })] as never);
            engine.setSort([{ field: 'price', order: 1 }]);
            engine.setSort([{ field: 'price', order: -1 }]);
            expect(storage.map.size).toBe(0);
            vi.advanceTimersByTime(400);
            expect(JSON.parse(storage.map.get('orders')!)).toMatchObject({ sort: [{ field: 'price', order: -1 }], version: 2 });
            const restored = vi.fn();
            const again = createDataGridEngine<Product>({ data: makeProducts(6), dataKey: 'id', plugins: [statePlugin({ stateKey: 'orders', stateStorage: storage })] });
            again.events.on('stateRestore', restored);
            expect(again.getSort()).toEqual([{ field: 'price', order: -1 }]);
            again.use('state')!.restore();
            expect(restored).toHaveBeenCalledTimes(1);
        } finally {
            vi.useRealTimers();
        }
    });

    it('stateSections picks what is saved; the root inputs win over the plugin options', () => {
        vi.useFakeTimers();
        try {
            const storage = new MemoryStorage();
            const engine = grid([statePlugin({ stateKey: 'wrong', stateStorage: storage })] as never, { stateKey: 'right', stateSections: ['sort'] });
            engine.setSort([{ field: 'price', order: 1 }]);
            engine.setFilters({ name: 'x' });
            vi.advanceTimersByTime(400);
            expect([...storage.map.keys()]).toEqual(['right']);
            const saved = JSON.parse(storage.map.get('right')!);
            expect(saved.sort).toBeDefined();
            expect(saved.filters).toBeUndefined();
        } finally {
            vi.useRealTimers();
        }
    });

    it('stateRestore false skips reading, flush writes now and clearState forgets', () => {
        const storage = new MemoryStorage();
        storage.set('k', serializeGridState({ sort: [{ field: 'id', order: -1 }], version: 2 }));
        const engine = grid([statePlugin({ stateKey: 'k', stateStorage: storage, stateRestore: false })] as never);
        expect(engine.getSort()).toEqual([]);
        engine.setSort([{ field: 'price', order: 1 }]);
        engine.use('state')!.flush();
        expect(JSON.parse(storage.get('k')!).sort).toEqual([{ field: 'price', order: 1 }]);
        engine.use('state')!.clearState();
        expect(storage.get('k')).toBeNull();
    });

    it('a storage that throws on write emits stateSaveError and keeps the grid', () => {
        const failing = {
            get: () => null,
            set: () => {
                throw new Error('quota');
            }
        };
        const engine = grid([statePlugin({ stateKey: 'k', stateStorage: failing })] as never);
        const seen = vi.fn();
        engine.events.on('stateSaveError', seen);
        engine.setSort([{ field: 'id', order: 1 }]);
        engine.use('state')!.flush();
        expect(seen).toHaveBeenCalledWith({ error: expect.any(Error), key: 'k' });
    });

    it('resolves local and session storage when they exist and tolerates none', () => {
        expect(resolveStateStorage({ get: () => null, set: () => undefined })).toBeDefined();
        expect(() => resolveStateStorage('local')).not.toThrow();
        expect(() => resolveStateStorage('session')).not.toThrow();
    });

    it('a state without stateKey writes nothing', () => {
        const storage = new MemoryStorage();
        const engine = grid([statePlugin({ stateStorage: storage })] as never);
        engine.setSort([{ field: 'id', order: 1 }]);
        engine.use('state')!.flush();
        expect(storage.map.size).toBe(0);
        expect(engine.use('state')!.restore()).toBeNull();
    });
});
