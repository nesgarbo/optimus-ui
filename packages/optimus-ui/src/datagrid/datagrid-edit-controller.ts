import type { DataGridCellAddress, DataGridEditingApi, DataGridEngineOptions } from '@openng/optimus-ui/types/datagrid';
import { cellsOfRange, lastSelectedRange } from './core';
import { dataGridEditorOfCell, dataGridTakesText } from './datagrid-edit-parts';
import type { DataGridRootBase } from './datagrid-root';

/**
 * The options of the root that belong to editing, history, changes, export and the clipboard, in the shape the engine takes. The root spreads
 * them into the options of the engine, which hands each to its plugin.
 *
 * @internal
 */
export function dataGridEditOptions(root: DataGridRootBase): Partial<DataGridEngineOptions<any>> {
    const options: Partial<DataGridEngineOptions<any>> = {
        copyHeaders: root.copyHeaders(),
        editMode: root.editMode(),
        editOnDataChange: root.editOnDataChange(),
        editTrigger: root.editTrigger(),
        exportLimit: root.exportLimit(),
        resortOnEdit: root.resortOnEdit()
    };
    const keys = root.editingKeys();
    if (keys !== undefined) options.editingKeys = keys;
    if (root.cellEditable()) options.cellEditable = root.cellEditable() as never;
    else options.cellEditable = undefined;
    options.validate = (root.validate() ?? undefined) as never;
    options.validateRow = (root.validateRow() ?? undefined) as never;
    if (root.printLimit() !== undefined) options.printLimit = root.printLimit() as number;
    if (root.history()) options.history = root.history();
    return options;
}

/** Roles whose arrow keys belong to the control. */
const OWN_ARROWS = new Set(['spinbutton', 'combobox', 'listbox', 'slider', 'searchbox', 'grid', 'tree', 'menu', 'radiogroup', 'tablist']);

/**
 * What the grid does with the pointer and the keyboard of an edit: a click or a key opens a cell, Enter, Tab and Escape end it, a press outside commits
 * it. It listens on the root element, so it needs nothing from the parts.
 *
 * @internal
 */
export class DataGridEditController {
    readonly #stops: Array<() => void> = [];

    constructor(
        private readonly root: DataGridRootBase,
        private readonly host: HTMLElement
    ) {
        this.on(host, 'click', (event) => this.onClick(event as MouseEvent));
        this.on(host, 'dblclick', (event) => this.onDoubleClick(event as MouseEvent));
        this.on(host, 'keydown', (event) => this.onKeydown(event as KeyboardEvent));
        this.on(host, 'focusout', (event) => this.onFocusOut(event as FocusEvent));
        this.on(host.ownerDocument, 'pointerdown', (event) => this.onPressOutside(event as PointerEvent), true);
    }

    destroy(): void {
        for (const stop of this.#stops.splice(0)) stop();
    }

    private on(target: EventTarget, type: string, listener: (event: Event) => void, capture = false): void {
        target.addEventListener(type, listener, capture);
        this.#stops.push(() => target.removeEventListener(type, listener, capture));
    }

    private get api(): DataGridEditingApi | undefined {
        return this.root.engine.use('editing');
    }

    private cellOf(target: EventTarget | null): { cell: HTMLElement; field: string; row: HTMLElement } | null {
        const element = target as HTMLElement | null;
        const cell = element?.closest?.<HTMLElement>('[data-part="cell"]');
        const row = cell?.closest<HTMLElement>('[data-part="row"]');
        const field = cell?.getAttribute('data-field');
        if (!cell || !row || !field || !this.host.contains(cell)) return null;
        return { cell, field, row };
    }

    // ---- Opening -------------------------------------------------------------------------------------------------------------------------

    private open(event: Event, kind: 'click' | 'dblclick'): void {
        const api = this.api;
        if (!api?.getOptions().mode || api.getOptions().mode !== 'cell') return;
        const found = this.cellOf(event.target);
        if (!found || found.cell.hasAttribute('data-editing')) return;
        const mouse = event as MouseEvent;
        if (mouse.shiftKey || mouse.ctrlKey || mouse.metaKey || mouse.altKey) return;
        if (!api.opensOn(kind)) return;
        // A press on a control of the cell (a button, a link) is that control's.
        const target = event.target as HTMLElement;
        if (target.closest('button, a[href], input, select, textarea, label, [role="checkbox"], [role="button"]') && !target.closest('[data-part="cell-editor"]')) return;
        const key = this.root.engine.getKey(Number(found.row.getAttribute('data-index')));
        if (!api.isEditable(found.field, key)) return;
        api.startEdit(key, found.field, { originalEvent: event });
    }

    private onClick(event: MouseEvent): void {
        if (event.defaultPrevented) return;
        this.open(event, 'click');
    }

    private onDoubleClick(event: MouseEvent): void {
        this.open(event, 'dblclick');
    }

    // ---- Keys ----------------------------------------------------------------------------------------------------------------------------

    private onKeydown(event: KeyboardEvent): void {
        const api = this.api;
        if (!api?.getOptions().mode) return;
        const target = event.target as HTMLElement;
        const editor = target.closest<HTMLElement>('[data-part="cell-editor"]');
        const found = this.cellOf(target);
        if (editor && found?.cell.hasAttribute('data-editing')) {
            this.editorKey(event, api, found);
            return;
        }
        if (found && target === found.cell) this.cellKey(event, api, found);
    }

    /** A printable key on a cell of a grid in cell mode opens it. */
    private cellKey(event: KeyboardEvent, api: DataGridEditingApi, found: { cell: HTMLElement; field: string; row: HTMLElement }): void {
        if (api.getOptions().mode !== 'cell' || event.defaultPrevented) return;
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
        if (event.key === ' ' && this.root.selectionMode()) return;
        if (!api.opensOn('key')) return;
        const key = this.root.engine.getKey(Number(found.row.getAttribute('data-index')));
        if (!api.isEditable(found.field, key)) return;
        const editor = dataGridEditorOfCell(found.cell);
        if (!editor || editor.usesDefaultInput()) api.startEdit(key, found.field, { originalEvent: event, text: event.key });
        else {
            editor.pendingText = event.key;
            if (!api.startEdit(key, found.field, { originalEvent: event })) editor.pendingText = null;
        }
        event.preventDefault();
    }

    /** Enter, Tab, Escape and the vertical arrows inside an open editor. */
    private editorKey(event: KeyboardEvent, api: DataGridEditingApi, found: { cell: HTMLElement; field: string; row: HTMLElement }): void {
        if (event.defaultPrevented || event.isComposing) return;
        const target = event.target as HTMLElement;
        const rowMode = api.getOptions().mode === 'row';
        const key = this.root.engine.getKey(Number(found.row.getAttribute('data-index')));
        const expanded = target.closest('[aria-expanded="true"]') !== null || target.getAttribute('aria-expanded') === 'true';
        switch (event.key) {
            case 'Escape': {
                if (expanded) return;
                api.cancelEdit(key, event);
                event.preventDefault();
                this.root.focusActive();
                return;
            }
            case 'Enter': {
                if (expanded || target instanceof HTMLTextAreaElement || target instanceof HTMLButtonElement) return;
                const fill = !rowMode && (event.ctrlKey || event.metaKey) ? this.rangeCells() : undefined;
                const result = api.commitEditWith({ ...(fill ? { fill } : {}), key, originalEvent: event, type: 'enter' });
                event.preventDefault();
                // Saving a row with Enter moves down a row as a cell does in the original.
                this.after(result, event.shiftKey ? -1 : 1, 0, rowMode);
                return;
            }
            case 'Tab': {
                if (rowMode) return;
                const result = api.commitEditWith({ key, originalEvent: event, type: 'tab' });
                event.preventDefault();
                this.after(result, 0, event.shiftKey ? -1 : 1, true);
                return;
            }
            case 'ArrowUp':
            case 'ArrowDown': {
                if (rowMode || expanded || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                if (!(target instanceof HTMLInputElement) || (!dataGridTakesText(target) && target.type !== 'checkbox')) return;
                const role = target.getAttribute('role');
                if (role && OWN_ARROWS.has(role)) return;
                const result = api.commitEditWith({ key, originalEvent: event, type: 'enter' });
                event.preventDefault();
                this.after(result, event.key === 'ArrowUp' ? -1 : 1, 0);
                return;
            }
        }
    }

    /** Moves the active cell once a commit went through. */
    private after(result: boolean | Promise<boolean>, rows: number, columns: number, forceFocus = false): void {
        const done = (ok: boolean): void => {
            if (!ok) return;
            this.root.moveActiveCell(rows, columns);
        };
        if (result instanceof Promise) void result.then(done);
        else done(result);
        if (forceFocus) this.root.focusActive();
    }

    /** The editable cells of the range selected last, for Ctrl+Enter. */
    private rangeCells(): DataGridCellAddress[] | undefined {
        const engine = this.root.engine;
        const range = lastSelectedRange(engine);
        return range ? cellsOfRange(engine, range).flat() : undefined;
    }

    // ---- Leaving -------------------------------------------------------------------------------------------------------------------------

    /** Whether a node is part of the open editor: the editor itself, or a popup one of its controls names. */
    private insideEditor(node: Node | null): boolean {
        if (!node) return false;
        const editing = this.host.querySelector<HTMLElement>('[data-part="cell"][data-editing]');
        if (!editing) return false;
        if (editing.contains(node)) return true;
        const document = this.host.ownerDocument;
        for (const control of Array.from(editing.querySelectorAll<HTMLElement>('[aria-controls], [aria-owns]'))) {
            for (const attribute of ['aria-controls', 'aria-owns']) {
                for (const id of (control.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean)) {
                    if (document.getElementById(id)?.contains(node)) return true;
                }
            }
        }
        // An overlay a PrimeNG control appends to the body belongs to the control that opened it.
        const panel = (node instanceof Element ? node : node.parentElement)?.closest('.p-overlay, .p-select-overlay, .p-datepicker-panel, .p-multiselect-overlay, .p-autocomplete-overlay');
        return !!panel && editing.querySelector('[aria-expanded="true"]') !== null;
    }

    private onPressOutside(event: PointerEvent): void {
        const api = this.api;
        if (!api || api.getOptions().mode !== 'cell' || !api.getEditing()) return;
        if (this.insideEditor(event.target as Node)) return;
        api.commitEditWith({ type: 'outside', originalEvent: event });
    }

    private onFocusOut(event: FocusEvent): void {
        const api = this.api;
        if (!api || api.getOptions().mode !== 'cell' || !api.getEditing()) return;
        const next = event.relatedTarget as Node | null;
        if (!next || this.insideEditor(next)) return;
        if (!(event.target as HTMLElement).closest?.('[data-part="cell"][data-editing]')) return;
        api.commitEditWith({ type: 'outside', originalEvent: event });
    }
}
