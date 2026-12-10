import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, afterNextRender, computed, contentChild, contentChildren, effect, forwardRef, inject, input, untracked, type Signal } from '@angular/core';
import type { DataGridKey } from '@openng/optimus-ui/types/datagrid';
import { normalizeKey } from './core/rows';
import { DATA_GRID_CELL_CONTEXT, DATA_GRID_ROW_CONTEXT } from './datagrid-context';
import { DATA_GRID_AUTO_EDITOR, DataGridPartBase } from './datagrid-parts';

/**
 * The parts of cell and row editing: `p-data-grid-cell-editor` with its display and content parts, `p-data-grid-row-editor` with its init, save
 * and cancel parts, and the templates that replace what they draw.
 *
 * @module datagrid-edit-parts
 */

// ---------------------------------------------------------------------------------------------------------------------------------------
// Contexts
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The state of the cell editor a part sits in. */
export interface DataGridCellEditorContext {
    /** Whether the validator has not answered for the draft yet. */
    readonly checking: Signal<boolean>;
    /** Whether the cell is open for editing. */
    readonly editing: Signal<boolean>;
    /** The validation message of the draft, or null. */
    readonly error: Signal<string | null>;
    /** The id of the element that shows the validation message, for `aria-describedby`. */
    readonly errorId: string;
    /** The text the grid shows for the stored value. */
    readonly formatted: Signal<string>;
    /** The draft while editing, else the stored value. */
    readonly value: Signal<unknown>;
    /** Ends the edit without a change. */
    cancel(event?: Event): void;
    /** Validates the draft, emits it as a change and ends the edit. */
    commit(event?: Event): boolean;
    /** Stores a draft value and validates it. */
    set(value: unknown): void;
}

export const DATA_GRID_CELL_EDITOR_CONTEXT = new InjectionToken<DataGridCellEditorContext>('DATA_GRID_CELL_EDITOR_CONTEXT');

/** The state of the row editor a part sits in. */
export interface DataGridRowEditorContext {
    /** The row is open for editing. */
    readonly editing: Signal<boolean>;
    /** The messages that kept the row open on its last save, by field; empty while the row has none. */
    readonly errors: Signal<Readonly<Record<string, string>>>;
    cancel(event?: Event): void;
    /** Opens every editable cell of the row. */
    init(event?: Event): void;
    /** Commits the row as one change. */
    save(event?: Event): void;
}

export const DATA_GRID_ROW_EDITOR_CONTEXT = new InjectionToken<DataGridRowEditorContext>('DATA_GRID_ROW_EDITOR_CONTEXT');

/** What a `pDataGridCellEditorDisplayDef` template receives while the cell is not being edited. */
export interface DataGridCellEditorDisplaySlotProps<T = any, _K extends string = string> {
    field: string;
    formatted: string;
    index: number;
    item: T;
    key: DataGridKey;
    value: unknown;
}

/** What a `pDataGridCellEditorContentDef` template receives while the cell is being edited. */
export interface DataGridCellEditorContentSlotProps<T = any, _K extends string = string> {
    cancel: () => void;
    checking: boolean;
    commit: () => boolean;
    error: string | null;
    errorId: string;
    field: string;
    item: T;
    key: DataGridKey;
    set: (value: unknown) => void;
    value: unknown;
}

/** What a `pDataGridRowEditorDef` template receives. */
export interface DataGridRowEditorSlotProps {
    cancel: (event?: Event) => void;
    editing: boolean;
    errors: Readonly<Record<string, string>>;
    init: (event?: Event) => void;
    isEditing: boolean;
    onCancelClick: (event?: Event) => void;
    onInitClick: (event?: Event) => void;
    onSaveClick: (event?: Event) => void;
    save: (event?: Event) => void;
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------------------------------------------------------------------

/**
 * Replaces what a `p-data-grid-cell-editor` shows while its cell is not edited.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridCellEditorDisplayDef]', standalone: true })
export class DataGridCellEditorDisplayDef<T = any, K extends string = never> {
    readonly template = inject<TemplateRef<DataGridCellEditorDisplaySlotProps<T, K> & { $implicit: DataGridCellEditorDisplaySlotProps<T, K> }>>(TemplateRef);
    /** The field of the cell; types `value` only. @group Props */
    readonly field = input<K | undefined>(undefined);
    /** Types `item` only. @group Props */
    readonly of = input<readonly T[] | unknown | null | undefined>(undefined);
    /** Types `item` only, for `*pDataGridCellEditorDisplayDef="let item = item of rows"`. @group Props */
    readonly pDataGridCellEditorDisplayDefOf = input<readonly T[] | unknown | null | undefined>(undefined);

    static ngTemplateContextGuard<T, K extends string>(_directive: DataGridCellEditorDisplayDef<T, K>, _context: unknown): _context is DataGridCellEditorDisplaySlotProps<T, K> & { $implicit: DataGridCellEditorDisplaySlotProps<T, K> } {
        return true;
    }
}

/**
 * Replaces the text field a `p-data-grid-cell-editor` shows while its cell is edited.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridCellEditorContentDef]', standalone: true })
export class DataGridCellEditorContentDef<T = any, K extends string = never> {
    readonly template = inject<TemplateRef<DataGridCellEditorContentSlotProps<T, K> & { $implicit: DataGridCellEditorContentSlotProps<T, K> }>>(TemplateRef);
    /** The field of the cell; types `value` and `set` only. @group Props */
    readonly field = input<K | undefined>(undefined);
    /** Types `item` only. @group Props */
    readonly of = input<readonly T[] | unknown | null | undefined>(undefined);
    /** Types `item` only, for `*pDataGridCellEditorContentDef="let item = item of rows"`. @group Props */
    readonly pDataGridCellEditorContentDefOf = input<readonly T[] | unknown | null | undefined>(undefined);

    static ngTemplateContextGuard<T, K extends string>(_directive: DataGridCellEditorContentDef<T, K>, _context: unknown): _context is DataGridCellEditorContentSlotProps<T, K> & { $implicit: DataGridCellEditorContentSlotProps<T, K> } {
        return true;
    }
}

/**
 * Replaces the buttons of a `p-data-grid-row-editor`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridRowEditorDef]', standalone: true })
export class DataGridRowEditorDef {
    readonly template = inject<TemplateRef<DataGridRowEditorSlotProps & { $implicit: DataGridRowEditorSlotProps }>>(TemplateRef);

    static ngTemplateContextGuard(_directive: DataGridRowEditorDef, _context: unknown): _context is DataGridRowEditorSlotProps & { $implicit: DataGridRowEditorSlotProps } {
        return true;
    }
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Cell editor
// ---------------------------------------------------------------------------------------------------------------------------------------

const FOCUSABLE = 'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], button:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled]), a[href]';

/** The editor of a cell element, so the grid can ask it how to open. */
const EDITORS = new WeakMap<HTMLElement, DataGridCellEditorDirective>();

/** The cell editor that sits in a cell element, if it has one. @internal */
export function dataGridEditorOfCell(cell: HTMLElement): DataGridCellEditorDirective | undefined {
    const element = cell.querySelector<HTMLElement>('[data-part="cell-editor"]');
    return element ? EDITORS.get(element) : undefined;
}

/** Whether a control takes typed text. @internal */
export function dataGridTakesText(element: Element | null): boolean {
    if (!element) return false;
    if (element instanceof HTMLTextAreaElement) return true;
    if (!(element instanceof HTMLInputElement)) return false;
    return !['checkbox', 'radio', 'button', 'submit', 'range', 'file', 'color', 'image', 'reset'].includes(element.type);
}

/** The text a draft shows in a text field. */
function textOfValue(value: unknown): string {
    if (value === null || value === undefined) return '';
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString().slice(0, value.getUTCHours() + value.getUTCMinutes() + value.getUTCSeconds() === 0 ? 10 : 19);
    return String(value);
}

/** The shared code of `p-data-grid-cell-editor` and `[pDataGridCellEditor]`: the state of one cell's edit. */
@Directive({
    selector: '[pDataGridCellEditor]',
    standalone: true,
    exportAs: 'pDataGridCellEditor',
    providers: [{ provide: DATA_GRID_CELL_EDITOR_CONTEXT, useFactory: () => inject(DataGridCellEditorDirective) }],
    host: { '[attr.data-editing]': 'editing() ? "" : null' }
})
export class DataGridCellEditorDirective extends DataGridPartBase implements DataGridCellEditorContext {
    readonly partName = 'cell-editor';
    private static counter = 0;
    protected readonly cell = inject(DATA_GRID_CELL_CONTEXT);
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);

    /** The column to edit; the field of the cell by default. @group Props */
    readonly field = input<string | undefined>(undefined);
    /** The id of the element that shows the validation message, for `aria-describedby`. */
    readonly errorId = `p-data-grid-cell-editor-error-${DataGridCellEditorDirective.counter++}`;

    readonly fieldName = computed(() => this.field() ?? this.cell.field());
    protected readonly api = computed(() => {
        this.grid.editTick();
        return this.grid.engine.use('editing') ?? null;
    });

    /** Whether this cell is open for editing. */
    readonly editing = computed(() => {
        this.grid.editTick();
        const api = this.api();
        if (!api) return false;
        const key = this.row.key();
        const field = this.fieldName();
        const open = api.getEditing();
        if (open && open.mode === 'cell') return normalizeKey(open.key) === normalizeKey(key) && open.field === field;
        return api.getEditingKeys().some((k) => normalizeKey(k) === normalizeKey(key)) && api.isEditable(field, key);
    });

    /** The text the grid shows for the stored value. */
    readonly formatted = computed(() => {
        this.grid.dataTick();
        this.grid.orderTick();
        this.grid.columnsTick();
        return this.grid.engine.getFormatted(this.row.index(), this.fieldName());
    });

    /** The stored value of the cell. */
    readonly stored = computed(() => {
        this.grid.dataTick();
        this.grid.orderTick();
        return this.grid.engine.getValueOfKey(this.row.key(), this.fieldName());
    });

    /** The draft while editing, else the stored value. */
    readonly value = computed<unknown>(() => {
        this.grid.editTick();
        const stored = this.stored();
        if (!this.editing()) return stored;
        const draft = this.api()?.getDraft(this.fieldName(), this.row.key());
        return draft !== undefined ? draft : stored;
    });

    /** The validation message of the draft, or null. */
    readonly error = computed<string | null>(() => {
        this.grid.editTick();
        if (!this.editing()) return null;
        return this.api()?.getError(this.fieldName(), this.row.key()) ?? null;
    });

    /** Whether the validator has not answered for the draft yet. */
    readonly checking = computed(() => {
        this.grid.editTick();
        return this.editing() && (this.api()?.isChecking(this.row.key()) ?? false);
    });

    /** The text a character typed on the cell opens it with, for an editor that is not the built-in field. @internal */
    pendingText: string | null = null;

    /** Whether the cell holds the editor the grid draws itself: the text field. @internal */
    usesDefaultInput(): boolean {
        return true;
    }

    set(value: unknown): void {
        this.api()?.setDraft(this.fieldName(), value, this.row.key());
    }

    commit(event?: Event): boolean {
        const result = this.api()?.commitEditWith({ key: this.row.key(), originalEvent: event, type: 'enter' });
        return result === true;
    }

    cancel(event?: Event): void {
        this.api()?.cancelEdit(this.row.key(), event);
    }

    constructor() {
        super();
        EDITORS.set(this.host.nativeElement, this);
        effect(() => {
            if (!this.editing()) return;
            untracked(() => afterNextRender(() => this.focusFirst(), { injector: this.injector }));
        });
    }

    /** Focuses the first control of the editor: a row edit focuses the cell it opened from only. */
    protected focusFirst(): void {
        const api = this.api();
        const open = api?.getEditing();
        if (open && open.mode === 'row' && open.field !== this.fieldName()) return;
        const host = this.host.nativeElement;
        const target = Array.from(host.querySelectorAll<HTMLElement>(FOCUSABLE)).find((el) => !el.hasAttribute('hidden') && el.closest('[hidden]') === null);
        if (!target) return;
        target.focus({ preventScroll: true });
        if (!dataGridTakesText(target)) return;
        const field = target as HTMLInputElement;
        const pending = this.pendingText;
        this.pendingText = null;
        if (pending !== null) {
            field.value = pending;
            field.dispatchEvent(new Event('input', { bubbles: true }));
            const end = field.value.length;
            field.setSelectionRange?.(end, end);
        } else if (open?.typed) {
            const end = field.value.length;
            field.setSelectionRange?.(end, end);
        } else field.select();
    }
}

/**
 * The editor of one cell. It shows the formatted value, and while its cell is edited a text field, a checkbox or the content you give it. Put it in a
 * `p-data-grid-cell`.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-cell-editor',
    standalone: true,
    exportAs: 'pDataGridCellEditor',
    imports: [NgTemplateOutlet],
    template: `
        <ng-content />
        @if (!editing() && displayDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: displayContext()" />
        }
        @if (editing() && contentDef(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: contentContext()" />
        }
        @if (editing() && !contentDef() && !contentPart()) {
            @if (kind() === 'checkbox') {
                <input
                    type="checkbox"
                    tabindex="-1"
                    data-scope="datagrid"
                    data-part="cell-editor-input"
                    [class]="grid.partClassOf('cell-editor-input')"
                    [checked]="value() === true"
                    [attr.aria-label]="label()"
                    [attr.aria-invalid]="error() ? 'true' : null"
                    [attr.aria-describedby]="error() ? errorId : null"
                    (change)="set($any($event.target).checked)"
                />
            } @else {
                <input
                    type="text"
                    tabindex="-1"
                    data-scope="datagrid"
                    data-part="cell-editor-input"
                    autocomplete="off"
                    [class]="grid.partClassOf('cell-editor-input')"
                    [attr.inputmode]="kind() === 'number' ? 'decimal' : null"
                    [value]="seed()"
                    [attr.aria-label]="label()"
                    [attr.aria-invalid]="error() ? 'true' : null"
                    [attr.aria-describedby]="error() || checking() ? errorId : null"
                    [attr.aria-busy]="checking() ? 'true' : null"
                    (input)="typed($any($event.target).value)"
                />
            }
        }
        @if (!editing() && !displayDef() && !displayPart()) {
            <ng-container>{{ formatted() }}</ng-container>
        }
        @if (editing() && (error() || checking())) {
            <span
                data-scope="datagrid"
                data-part="cell-editor-error"
                [class]="grid.partClassOf('cell-editor-error')"
                [id]="errorId"
                [attr.data-checking]="!error() && checking() ? '' : null"
                [attr.data-align]="align()"
                [attr.data-placement]="placement()"
                >{{ error() ?? checkingText() }}</span
            >
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridCellEditorDirective, useExisting: forwardRef(() => DataGridCellEditor) },
        { provide: DATA_GRID_CELL_EDITOR_CONTEXT, useExisting: forwardRef(() => DataGridCellEditor) }
    ]
})
export class DataGridCellEditor extends DataGridCellEditorDirective {
    protected readonly displayDef = contentChild(DataGridCellEditorDisplayDef);
    protected readonly contentDef = contentChild(DataGridCellEditorContentDef);
    protected readonly displayPart = contentChild(forwardRef(() => DataGridCellEditorDisplayDirective));
    protected readonly contentPart = contentChild(forwardRef(() => DataGridCellEditorContentDirective));
    override usesDefaultInput(): boolean {
        return !this.contentDef() && !this.contentPart();
    }

    protected readonly kind = computed(() => {
        this.grid.columnsTick();
        return this.api()?.getEditorKind(this.fieldName()) ?? 'text';
    });

    protected readonly label = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.titleOf(this.fieldName());
    });

    protected readonly align = computed(() => {
        this.grid.columnsTick();
        const def = this.grid.engine.columns.def(this.fieldName());
        if (def?.align) return def.align === 'start' ? null : def.align;
        return def?.dataType === 'number' || def?.dataType === 'bigint' ? 'end' : null;
    });

    protected readonly placement = computed(() => {
        if (!this.editing()) return null;
        const host = this.host.nativeElement;
        const container = this.grid.container();
        if (!container) return null;
        const room = container.getBoundingClientRect().bottom - host.getBoundingClientRect().bottom;
        return room < 40 ? 'above' : null;
    });

    protected readonly checkingText = computed(() => this.grid.engine.localeText().validating);

    /** The text of the field when the edit opened: the typed character, or the value. */
    protected readonly seed = computed(() => {
        if (!this.editing()) return '';
        return untracked(() => {
            const open = this.api()?.getEditing();
            if (open && open.mode === 'cell' && open.text !== undefined) return open.text;
            const draft = this.api()?.getDraft(this.fieldName(), this.row.key());
            return textOfValue(draft !== undefined ? draft : this.stored());
        });
    });

    protected readonly displayContext = computed(() => {
        const base = { field: this.fieldName(), formatted: this.formatted(), index: this.row.index(), item: this.row.item(), key: this.row.key(), value: this.stored() };
        return { $implicit: base, ...base };
    });

    protected readonly contentContext = computed(() => {
        const base = {
            cancel: () => this.cancel(),
            checking: this.checking(),
            commit: () => this.commit(),
            error: this.error(),
            errorId: this.errorId,
            field: this.fieldName(),
            item: this.row.item(),
            key: this.row.key(),
            set: (value: unknown) => this.set(value),
            value: this.value()
        };
        return { $implicit: base, ...base };
    });

    protected typed(text: string): void {
        this.api()?.setDraftText(this.fieldName(), text, this.row.key());
    }
}

/** The state of the editor a display or a content part sits in. */
@Directive()
abstract class DataGridCellEditorPart extends DataGridPartBase {
    protected readonly editor = inject(DATA_GRID_CELL_EDITOR_CONTEXT);
    /** The field of the cell; types `value` only. @group Props */
    readonly field = input<string | undefined>(undefined);
    readonly value = computed(() => this.editor.value());
    readonly error = this.editor.error;
    readonly errorId = this.editor.errorId;
    readonly checking = this.editor.checking;
    readonly formatted = this.editor.formatted;
    abstract readonly kind: 'display' | 'content';
    abstract readonly shown: Signal<boolean>;
    set(value: unknown): void {
        this.editor.set(value);
    }
    commit(event?: Event): boolean {
        return this.editor.commit(event);
    }
    cancel(event?: Event): void {
        this.editor.cancel(event);
    }
}

/** The shared code of `p-data-grid-cell-editor-display` and `[pDataGridCellEditorDisplay]`. */
@Directive({
    selector: '[pDataGridCellEditorDisplay]',
    standalone: true,
    exportAs: 'pDataGridCellEditorDisplay',
    host: { '[attr.hidden]': 'shown() ? null : ""' }
})
export class DataGridCellEditorDisplayDirective extends DataGridCellEditorPart {
    readonly partName = 'cell-editor-display';
    readonly kind = 'display' as const;
    readonly shown = computed(() => !this.editor.editing());
}

/** What a `p-data-grid-cell-editor` shows while its cell is not edited, as element content. @group Components */
@Component({
    selector: 'p-data-grid-cell-editor-display',
    standalone: true,
    exportAs: 'pDataGridCellEditorDisplay',
    template: `
        @if (shown()) {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridCellEditorDisplayDirective, useExisting: forwardRef(() => DataGridCellEditorDisplay) }]
})
export class DataGridCellEditorDisplay extends DataGridCellEditorDisplayDirective {}

/** The shared code of `p-data-grid-cell-editor-content` and `[pDataGridCellEditorContent]`. */
@Directive({
    selector: '[pDataGridCellEditorContent]',
    standalone: true,
    exportAs: 'pDataGridCellEditorContent',
    host: { '[attr.hidden]': 'shown() ? null : ""', '[attr.data-editing]': 'shown() ? "" : null' }
})
export class DataGridCellEditorContentDirective extends DataGridCellEditorPart {
    readonly partName = 'cell-editor-content';
    readonly kind = 'content' as const;
    readonly shown = computed(() => this.editor.editing());
}

/** What a `p-data-grid-cell-editor` shows while its cell is edited, as element content. @group Components */
@Component({
    selector: 'p-data-grid-cell-editor-content',
    standalone: true,
    exportAs: 'pDataGridCellEditorContent',
    template: `
        @if (shown()) {
            <ng-content />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridCellEditorContentDirective, useExisting: forwardRef(() => DataGridCellEditorContent) }]
})
export class DataGridCellEditorContent extends DataGridCellEditorContentDirective {}

// ---------------------------------------------------------------------------------------------------------------------------------------
// Row editor
// ---------------------------------------------------------------------------------------------------------------------------------------

/** The shared code of `p-data-grid-row-editor` and `[pDataGridRowEditor]`. */
@Directive({
    selector: '[pDataGridRowEditor]',
    standalone: true,
    exportAs: 'pDataGridRowEditor',
    providers: [{ provide: DATA_GRID_ROW_EDITOR_CONTEXT, useFactory: () => inject(DataGridRowEditorDirective) }],
    host: { '[attr.data-editing]': 'editing() ? "" : null' }
})
export class DataGridRowEditorDirective extends DataGridPartBase implements DataGridRowEditorContext {
    readonly partName = 'row-editor';
    protected readonly row = inject(DATA_GRID_ROW_CONTEXT);
    protected readonly cell = inject(DATA_GRID_CELL_CONTEXT, { optional: true });

    /** The row is open for editing. */
    readonly editing = computed(() => {
        this.grid.editTick();
        return this.grid.isRowEditing(this.row.key());
    });

    /** The messages that kept the row open on its last save, by field; empty while the row has none. */
    readonly errors = computed<Readonly<Record<string, string>>>(() => {
        this.grid.editTick();
        return this.grid.engine.use('editing')?.getErrors(this.row.key()) ?? {};
    });

    init(event?: Event): void {
        this.row.initEdit(undefined, event);
    }

    save(event?: Event): void {
        this.row.saveEdit(event);
    }

    cancel(event?: Event): void {
        this.row.cancelEdit(event);
    }
}

/** The actions a row editor button runs. */
export type DataGridRowEditorActionKind = 'init' | 'save' | 'cancel';

/** The shared base of the init, save and cancel parts. */
@Directive()
abstract class DataGridRowEditorActionBase extends DataGridPartBase {
    protected readonly editor = inject(DATA_GRID_ROW_EDITOR_CONTEXT);
    abstract readonly action: DataGridRowEditorActionKind;
    /** Init shows while the row is not edited, save and cancel while it is. */
    readonly shown = computed(() => (this.action === 'init' ? !this.editor.editing() : this.editor.editing()));

    protected readonly label = computed(() => {
        const text = this.grid.engine.localeText();
        return this.action === 'init' ? text.editRow : this.action === 'save' ? text.saveRow : text.cancelRowEdit;
    });

    run(event: Event): void {
        if (this.action === 'init') this.editor.init(event);
        else if (this.action === 'save') this.editor.save(event);
        else this.editor.cancel(event);
    }
}

/** What the row editor part directives share: a host that hides and a button that runs the action. */
const ACTION_TEMPLATE = `<button type="button" tabindex="-1" data-scope="datagrid" data-part="row-editor-button" [attr.data-action]="action" [class]="grid.partClassOf('row-editor-button')" [attr.aria-label]="label()" (click)="run($event)"><ng-content /></button>`;

/** The shared code of `p-data-grid-row-editor-init` and `[pDataGridRowEditorInit]`. */
@Directive({ selector: '[pDataGridRowEditorInit]', standalone: true, exportAs: 'pDataGridRowEditorInit', host: { '[attr.hidden]': 'shown() ? null : ""' } })
export class DataGridRowEditorInitDirective extends DataGridRowEditorActionBase {
    readonly partName = 'row-editor-init';
    readonly action = 'init' as const;
}

/** The button that opens the row for editing. Put an icon in it. @group Components */
@Component({
    selector: 'p-data-grid-row-editor-init',
    standalone: true,
    exportAs: 'pDataGridRowEditorInit',
    template: ACTION_TEMPLATE,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridRowEditorActionBase, useExisting: forwardRef(() => DataGridRowEditorInit) },
        { provide: DataGridRowEditorInitDirective, useExisting: forwardRef(() => DataGridRowEditorInit) }
    ]
})
export class DataGridRowEditorInit extends DataGridRowEditorInitDirective {}

/** The shared code of `p-data-grid-row-editor-save` and `[pDataGridRowEditorSave]`. */
@Directive({ selector: '[pDataGridRowEditorSave]', standalone: true, exportAs: 'pDataGridRowEditorSave', host: { '[attr.hidden]': 'shown() ? null : ""' } })
export class DataGridRowEditorSaveDirective extends DataGridRowEditorActionBase {
    readonly partName = 'row-editor-save';
    readonly action = 'save' as const;
}

/** The button that saves the row. Put an icon in it. @group Components */
@Component({
    selector: 'p-data-grid-row-editor-save',
    standalone: true,
    exportAs: 'pDataGridRowEditorSave',
    template: ACTION_TEMPLATE,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridRowEditorActionBase, useExisting: forwardRef(() => DataGridRowEditorSave) },
        { provide: DataGridRowEditorSaveDirective, useExisting: forwardRef(() => DataGridRowEditorSave) }
    ]
})
export class DataGridRowEditorSave extends DataGridRowEditorSaveDirective {}

/** The shared code of `p-data-grid-row-editor-cancel` and `[pDataGridRowEditorCancel]`. */
@Directive({ selector: '[pDataGridRowEditorCancel]', standalone: true, exportAs: 'pDataGridRowEditorCancel', host: { '[attr.hidden]': 'shown() ? null : ""' } })
export class DataGridRowEditorCancelDirective extends DataGridRowEditorActionBase {
    readonly partName = 'row-editor-cancel';
    readonly action = 'cancel' as const;
}

/** The button that drops the changes of the row. Put an icon in it. @group Components */
@Component({
    selector: 'p-data-grid-row-editor-cancel',
    standalone: true,
    exportAs: 'pDataGridRowEditorCancel',
    template: ACTION_TEMPLATE,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridRowEditorActionBase, useExisting: forwardRef(() => DataGridRowEditorCancel) },
        { provide: DataGridRowEditorCancelDirective, useExisting: forwardRef(() => DataGridRowEditorCancel) }
    ]
})
export class DataGridRowEditorCancel extends DataGridRowEditorCancelDirective {}

/**
 * The buttons of a row: Edit, and Save and Cancel while the row is open. Put it in an actions cell. Part tags inside it, or a `pDataGridRowEditorDef`
 * template, replace the buttons.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-row-editor',
    standalone: true,
    exportAs: 'pDataGridRowEditor',
    imports: [NgTemplateOutlet],
    template: `
        <ng-content />
        @if (def(); as def) {
            <ng-container *ngTemplateOutlet="def.template; context: context()" />
        } @else if (parts().length === 0) {
            @if (editing()) {
                <button type="button" tabindex="-1" data-scope="datagrid" data-part="row-editor-save" data-action="save" [class]="grid.partClassOf('row-editor-button')" (click)="save($event)">{{ saveText() }}</button>
                <button type="button" tabindex="-1" data-scope="datagrid" data-part="row-editor-cancel" data-action="cancel" [class]="grid.partClassOf('row-editor-button')" (click)="cancel($event)">{{ cancelText() }}</button>
            } @else {
                <button type="button" tabindex="-1" data-scope="datagrid" data-part="row-editor-init" data-action="init" [class]="grid.partClassOf('row-editor-button')" (click)="init($event)">{{ editText() }}</button>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        { provide: DataGridRowEditorDirective, useExisting: forwardRef(() => DataGridRowEditor) },
        { provide: DATA_GRID_ROW_EDITOR_CONTEXT, useExisting: forwardRef(() => DataGridRowEditor) }
    ]
})
export class DataGridRowEditor extends DataGridRowEditorDirective {
    protected readonly def = contentChild(DataGridRowEditorDef);
    protected readonly parts = contentChildren(DataGridRowEditorActionBase, { descendants: true });
    protected readonly editText = computed(() => this.grid.engine.localeText().editRow);
    protected readonly saveText = computed(() => this.grid.engine.localeText().saveRow);
    protected readonly cancelText = computed(() => this.grid.engine.localeText().cancelRowEdit);
    protected readonly context = computed(() => {
        const base: DataGridRowEditorSlotProps = {
            cancel: (event) => this.cancel(event),
            editing: this.editing(),
            errors: this.errors(),
            init: (event) => this.init(event),
            isEditing: this.editing(),
            onCancelClick: (event) => this.cancel(event),
            onInitClick: (event) => this.init(event),
            onSaveClick: (event) => this.save(event),
            save: (event) => this.save(event)
        };
        return { $implicit: base, ...base };
    });
}

// The cell draws the editor itself for an editable column whose cell has no editor of its own.
DATA_GRID_AUTO_EDITOR.component = DataGridCellEditor;
