import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, TemplateRef, booleanAttribute, computed, contentChild, forwardRef, inject, input, signal } from '@angular/core';
import type { DataGridKey } from '@openng/optimus-ui/types/datagrid';
import { copySelection, cutSelection, pasteClipboard } from './core';
import { DataGridPartBase } from './datagrid-parts';
import { requestFrame } from './core/frame';

/**
 * The context menu: a menu for the cell under a right click or the context menu key, with the items of a template, the items plugins contribute and
 * the default items.
 *
 * @module datagrid-menu-parts
 */

/** An item a plugin adds to the context menu, as a part draws it. */
export interface DataGridContextMenuContribution {
    command: string;
    /** The commands plugin says the command cannot run in this grid. */
    disabled: boolean;
    icon: string;
    id: string;
    label: string;
    /** Whether a toggle item is pressed, undefined for an item that is not a toggle. */
    pressed: boolean | undefined;
    run(event?: Event): boolean;
}

/** What a `pDataGridContextMenuDef` template receives. */
export interface DataGridContextMenuSlotProps<T = any> {
    close: () => void;
    /** The items plugins add to the menu for this cell, labelled in the grid's locale. */
    contributions: readonly DataGridContextMenuContribution[];
    field: string;
    /** The place of the row in the view. */
    index: number;
    /** The row object, or undefined for a columnar source. */
    item: T | undefined;
    key: DataGridKey;
    /** Runs the command of a contributed item with this cell. */
    runContribution: (id: string, event?: Event) => boolean;
    /** The text the cell shows. */
    text: string;
    value: unknown;
}

export type DataGridContextMenuContributed = 'append' | 'none';

/**
 * The items of the context menu: `<ng-template pDataGridContextMenuDef let-menu>`.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridContextMenuDef]', standalone: true })
export class DataGridContextMenuDef<T = any> {
    readonly template = inject<TemplateRef<DataGridContextMenuSlotProps<T> & { $implicit: DataGridContextMenuSlotProps<T> }>>(TemplateRef);
    /** The rows or the data source of the grid, given only to type `item` in the template context. @group Props */
    readonly pDataGridContextMenuDefOf = input<readonly T[] | unknown | null | undefined>(undefined);

    static ngTemplateContextGuard<T>(_directive: DataGridContextMenuDef<T>, _context: unknown): _context is DataGridContextMenuSlotProps<T> & { $implicit: DataGridContextMenuSlotProps<T> } {
        return true;
    }
}

/**
 * Draws the items plugins contribute: `<ng-template pDataGridContextMenuContributionDef let-item>`; call `item.run(event)` on click.
 *
 * @group Directives
 */
@Directive({ selector: '[pDataGridContextMenuContributionDef]', standalone: true })
export class DataGridContextMenuContributionDef {
    readonly template = inject<TemplateRef<DataGridContextMenuContribution & { $implicit: DataGridContextMenuContribution }>>(TemplateRef);

    static ngTemplateContextGuard(_directive: DataGridContextMenuContributionDef, _context: unknown): _context is DataGridContextMenuContribution & { $implicit: DataGridContextMenuContribution } {
        return true;
    }
}

interface MenuTarget {
    field: string;
    index: number;
    item: unknown;
    key: DataGridKey;
    text: string;
    value: unknown;
}

interface DefaultItem {
    disabled: boolean;
    id: string;
    label: string;
    run: () => void;
}

/** The shared code of `p-data-grid-context-menu` and `[pDataGridContextMenu]`. */
@Directive({
    selector: '[pDataGridContextMenu]',
    standalone: true,
    exportAs: 'pDataGridContextMenu',
    host: {
        role: 'menu',
        popover: 'manual',
        '[attr.aria-label]': 'ariaLabel() ?? null',
        '[attr.data-open]': 'open() ? "" : null',
        '[attr.hidden]': 'open() ? null : ""',
        '(keydown)': 'onKeydown($event)',
        '(click)': 'onClick($event)'
    }
})
export class DataGridContextMenuDirective extends DataGridPartBase {
    readonly partName = 'context-menu';

    /** The name of the menu for assistive technology. @group Props */
    readonly ariaLabel = input<string | undefined>(undefined);
    /** `append` (the default) draws the items plugins add after the items of the template; `none` leaves them to a template that draws `contributions`. @group Props */
    readonly contributed = input<DataGridContextMenuContributed>('append');
    /** Adds the default items: copy, cut, paste, insert and delete row, undo, redo, pin row and hide column; each is disabled where it does not apply. @group Props */
    readonly defaultItems = input(false, { transform: booleanAttribute });

    protected readonly target = signal<MenuTarget | null>(null);
    /** Whether the menu is open. */
    readonly open = computed(() => this.target() !== null);
    #row: HTMLElement | null = null;
    #opener: HTMLElement | null = null;

    constructor() {
        super();
        const host = this.grid.el.nativeElement as HTMLElement;
        const document = host.ownerDocument;
        const contextmenu = (event: Event) => this.onContextMenu(event as MouseEvent);
        const keydown = (event: Event) => this.onGridKey(event as KeyboardEvent);
        const press = (event: Event) => {
            if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close(false);
        };
        const dismiss = () => this.open() && this.close(false);
        host.addEventListener('contextmenu', contextmenu);
        host.addEventListener('keydown', keydown);
        document.addEventListener('pointerdown', press, true);
        host.addEventListener('scroll', dismiss, true);
        document.defaultView?.addEventListener('resize', dismiss);
        inject(DestroyRef).onDestroy(() => {
            host.removeEventListener('contextmenu', contextmenu);
            host.removeEventListener('keydown', keydown);
            host.removeEventListener('scroll', dismiss, true);
            document.removeEventListener('pointerdown', press, true);
            document.defaultView?.removeEventListener('resize', dismiss);
        });
    }

    // ---- The cell under the menu ---------------------------------------------------------------------------------------------------------

    private targetOf(cell: HTMLElement): MenuTarget | null {
        const row = cell.closest<HTMLElement>('[data-part="row"]');
        const field = cell.getAttribute('data-field');
        if (!row || !field) return null;
        const index = Number(row.getAttribute('data-index'));
        const engine = this.grid.engine;
        if (engine.getRowKind(index) !== 'data') return null;
        return { field, index, item: engine.getItem(index), key: engine.getKey(index), text: engine.getFormatted(index, field), value: engine.getValue(index, field) };
    }

    private onContextMenu(event: MouseEvent): void {
        if (event.shiftKey || event.defaultPrevented) return;
        const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-part="cell"]');
        if (!cell || !this.grid.el.nativeElement.contains(cell)) return;
        const target = this.targetOf(cell);
        if (!target) return;
        event.preventDefault();
        this.show(target, cell, event.clientX, event.clientY);
    }

    private onGridKey(event: KeyboardEvent): void {
        if (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) return;
        const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-part="cell"]');
        if (!cell) return;
        const target = this.targetOf(cell);
        if (!target) return;
        event.preventDefault();
        const box = cell.getBoundingClientRect();
        this.show(target, cell, box.left + Math.min(24, box.width / 2), box.bottom - box.height / 2);
    }

    private show(target: MenuTarget, cell: HTMLElement, x: number, y: number): void {
        if (this.open()) this.close(false);
        this.grid.engine.focusCell(target.key, target.field);
        this.#opener = cell;
        this.#row = cell.closest<HTMLElement>('[data-part="row"]');
        this.#row?.setAttribute('data-context-menu', '');
        const element = this.host.nativeElement;
        element.style.cssText = `position: fixed; margin: 0px; inset: ${y}px auto auto ${x}px;`;
        this.target.set(target);
        try {
            element.showPopover?.();
        } catch {
            /* the element is already open */
        }
        // The menu draws after the target is set: it moves in view and the first item takes the focus.
        const view = element.ownerDocument.defaultView;
        const place = (attempt: number) => {
            const box = element.getBoundingClientRect();
            if (box.height === 0 && attempt < 5) {
                requestFrame(() => place(attempt + 1));
                return;
            }
            const left = Math.max(0, Math.min(x, (view?.innerWidth ?? x + box.width) - box.width));
            const top = Math.max(0, Math.min(y, (view?.innerHeight ?? y + box.height) - box.height));
            element.style.inset = `${top}px auto auto ${left}px`;
            this.items()[0]?.focus();
        };
        requestFrame(() => place(0));
    }

    /** Closes the menu; the focus goes back to the cell unless `focus` is false. */
    close(focus = true): void {
        if (!this.open()) return;
        this.target.set(null);
        this.#row?.removeAttribute('data-context-menu');
        this.#row = null;
        try {
            this.host.nativeElement.hidePopover?.();
        } catch {
            /* not open as a popover */
        }
        if (focus) {
            const opener = this.#opener;
            if (opener?.isConnected) opener.focus({ preventScroll: true });
            else this.grid.focusActive();
        }
        this.#opener = null;
    }

    // ---- Keyboard and items ---------------------------------------------------------------------------------------------------------------

    private items(): HTMLElement[] {
        return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')).filter(
            (el) => !(el as HTMLButtonElement).disabled && el.getAttribute('aria-disabled') !== 'true'
        );
    }

    protected onKeydown(event: KeyboardEvent): void {
        const items = this.items();
        const at = items.indexOf(event.target as HTMLElement);
        let next: HTMLElement | undefined;
        switch (event.key) {
            case 'Escape':
                event.preventDefault();
                event.stopPropagation();
                this.close(true);
                return;
            case 'ArrowDown':
                next = items[(at + 1) % items.length];
                break;
            case 'ArrowUp':
                next = items[(at <= 0 ? items.length : at) - 1];
                break;
            case 'Home':
                next = items[0];
                break;
            case 'End':
                next = items[items.length - 1];
                break;
            case 'Tab':
                event.preventDefault();
                this.close(true);
                return;
            default:
                return;
        }
        event.preventDefault();
        next?.focus();
    }

    /** A press on an item closes the menu once its own handler ran. */
    protected onClick(event: Event): void {
        const item = (event.target as HTMLElement).closest('[role^="menuitem"]');
        if (!item || (item as HTMLButtonElement).disabled) return;
        queueMicrotask(() => this.close(true));
    }

    // ---- What the template and the contributions get ---------------------------------------------------------------------------------------

    /** The items plugins add for the open cell. */
    protected readonly contributions = computed<readonly DataGridContextMenuContribution[]>(() => {
        const target = this.target();
        if (!target) return [];
        this.grid.selectionTick();
        const engine = this.grid.engine;
        const text = engine.localeText() as unknown as Record<string, string>;
        const list: DataGridContextMenuContribution[] = [];
        if (engine.use('fillHandle')?.enabled && engine.getSelection().ranges.length > 0) {
            for (const [id, label] of [
                ['fillHandle.down', text.fillDown],
                ['fillHandle.right', text.fillRight]
            ] as const) {
                list.push({ command: id, disabled: !engine.use('editing'), icon: '', id, label, pressed: undefined, run: () => engine.executeCommand(id) });
            }
        }
        if (this.grid.selectionMode() && this.grid.selectionUnit() !== 'row') {
            list.push({
                command: 'selection.rangeToHere',
                disabled: false,
                icon: '',
                id: 'selection.rangeToHere',
                label: text.selectRangeToHere,
                pressed: undefined,
                run: () => {
                    const changed = engine.extendSelectionTo(target.key, target.field);
                    if (changed) engine.notifySelectionByUser('row');
                    return changed;
                }
            });
        }
        return list;
    });

    protected readonly menuContext = computed(() => {
        const target = this.target();
        if (!target) return null;
        const contributions = this.contributions();
        const base: DataGridContextMenuSlotProps = {
            close: () => this.close(true),
            contributions,
            field: target.field,
            index: target.index,
            item: target.item,
            key: target.key,
            runContribution: (id, event) => contributions.find((c) => c.id === id)?.run(event) ?? false,
            text: target.text,
            value: target.value
        };
        return { $implicit: base, ...base };
    });

    /** The default items for the open cell, each disabled where its plugin or state does not allow it. */
    protected readonly defaults = computed<readonly DefaultItem[]>(() => {
        const target = this.target();
        if (!target || !this.defaultItems()) return [];
        this.grid.selectionTick();
        this.grid.editTick();
        const grid = this.grid;
        const engine = grid.engine;
        const text = engine.localeText() as unknown as Record<string, string>;
        const selected = engine.getSelection().ranges.length > 0 || engine.getSelection().keys.size > 0 || engine.getSelection().all;
        const editing = !!engine.use('editing');
        const commands = !!engine.use('rowCommands');
        const frozen = engine.use('frozen');
        const write = (result: { text: string; html: string } | null): void => {
            if (!result) return;
            const clipboard = this.host.nativeElement.ownerDocument.defaultView?.navigator.clipboard;
            void clipboard?.writeText(result.text);
        };
        const list: DefaultItem[] = [
            { disabled: !selected, id: 'copy', label: text.menuCopy, run: () => write(copySelection(engine, { headers: grid.copyHeaders() })) },
            { disabled: !selected, id: 'copyWithHeaders', label: text.menuCopyWithHeaders, run: () => write(copySelection(engine, { headers: true })) },
            { disabled: !editing || !selected, id: 'cut', label: text.menuCut, run: () => write(cutSelection(engine, { headers: grid.copyHeaders() })) },
            {
                disabled: !editing,
                id: 'paste',
                label: text.menuPaste,
                run: () => {
                    const clipboard = this.host.nativeElement.ownerDocument.defaultView?.navigator.clipboard;
                    void clipboard?.readText().then((value) => pasteClipboard(engine, { text: value }));
                }
            },
            { disabled: !commands || !grid.newRow(), id: 'insertAbove', label: text.menuInsertRowAbove, run: () => grid.insertRow('before', target.key) },
            { disabled: !commands || !grid.newRow(), id: 'insertBelow', label: text.menuInsertRowBelow, run: () => grid.insertRow('after', target.key) },
            { disabled: !commands, id: 'deleteRow', label: text.menuDeleteRow, run: () => grid.removeRows([target.key]) },
            { disabled: !grid.canUndo(), id: 'undo', label: text.menuUndo, run: () => grid.undo() },
            { disabled: !grid.canRedo(), id: 'redo', label: text.menuRedo, run: () => grid.redo() }
        ];
        const top = frozen?.getFrozen() ?? [];
        const bottom = frozen?.getFrozenBottom() ?? [];
        const key = String(target.key);
        if (top.some((k) => String(k) === key) || bottom.some((k) => String(k) === key)) {
            list.push({
                disabled: !frozen,
                id: 'unpin',
                label: text.menuUnpinRow,
                run: () => {
                    frozen?.setFrozen(top.filter((k) => String(k) !== key));
                    frozen?.setFrozenBottom(bottom.filter((k) => String(k) !== key));
                }
            });
        } else {
            list.push({ disabled: !frozen, id: 'pinTop', label: text.menuPinRowTop, run: () => frozen?.setFrozen([...top, target.key]) });
            list.push({ disabled: !frozen, id: 'pinBottom', label: text.menuPinRowBottom, run: () => frozen?.setFrozenBottom([...bottom, target.key]) });
        }
        list.push({ disabled: false, id: 'hideColumn', label: text.menuHideColumn, run: () => grid.setColumnsHidden([target.field], true) });
        return list;
    });
}

/**
 * A menu for the cell under a right click or the context menu key. Put it anywhere inside the root and draw the items in a `pDataGridContextMenuDef`
 * template; Shift brings back the browser's menu.
 *
 * @group Components
 */
@Component({
    selector: 'p-data-grid-context-menu',
    standalone: true,
    exportAs: 'pDataGridContextMenu',
    imports: [NgTemplateOutlet],
    template: `
        @if (menuContext(); as context) {
            @if (def(); as def) {
                <ng-container *ngTemplateOutlet="def.template; context: context" />
            }
            @if (contributed() === 'append') {
                @for (item of context.contributions; track item.id) {
                    @if (contributionDef(); as custom) {
                        <ng-container *ngTemplateOutlet="custom.template; context: { $implicit: item, id: item.id, label: item.label, icon: item.icon, disabled: item.disabled, pressed: item.pressed, run: item.run, command: item.command }" />
                    } @else {
                        <button type="button" [attr.role]="item.pressed === undefined ? 'menuitem' : 'menuitemcheckbox'" [attr.aria-checked]="item.pressed ?? null" [disabled]="item.disabled" (click)="item.run($event)">{{ item.label }}</button>
                    }
                }
            }
            @for (item of defaults(); track item.id) {
                <button type="button" role="menuitem" [disabled]="item.disabled" (click)="item.run()">{{ item.label }}</button>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridContextMenuDirective, useExisting: forwardRef(() => DataGridContextMenu) }]
})
export class DataGridContextMenu extends DataGridContextMenuDirective {
    protected readonly def = contentChild(DataGridContextMenuDef);
    protected readonly contributionDef = contentChild(DataGridContextMenuContributionDef);
}
