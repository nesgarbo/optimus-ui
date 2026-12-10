import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, Injector, afterNextRender, computed, forwardRef, inject, input, numberAttribute, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import type { DataGridFilterCondition, DataGridFilterGroup, DataGridFilterMatchMode } from '@openng/optimus-ui/types/datagrid';
import { defaultMatchMode, fillText, isActiveRule, isPivotField, matchModesFor } from './core';
import { DATA_GRID_CONTEXT } from './datagrid-context';
import { DataGridPartBase } from './datagrid-parts';

/**
 * The filter builder: the filter query as a tree of conditions and groups, each group joined by AND or OR, with a part to bind controls to and the
 * preset UI that draws it.
 *
 * @module datagrid-filter-builder
 */

type Node = DataGridFilterCondition | DataGridFilterGroup;
type Path = ReadonlyArray<number>;

const EMPTY: DataGridFilterGroup = { operator: 'and', conditions: [] };
const MODES_WITHOUT_LIST = new Set(['in', 'notIn', 'custom']);
const MODES_WITH_OPTIONS = new Set(['equals', 'notEquals', 'isEmpty', 'isNotEmpty']);
const NO_VALUE = new Set(['isEmpty', 'isNotEmpty']);

/** A column the builder offers. */
export interface DataGridFilterBuilderColumn {
    readonly dataType: string | undefined;
    readonly field: string;
    readonly title: string;
}

/** An entry of the move menu of a condition or a group. */
export interface DataGridFilterBuilderMove {
    readonly group?: Path;
    readonly kind: 'up' | 'down' | 'out' | 'into';
    readonly to: Path;
}

const isGroup = (node: Node): node is DataGridFilterGroup => 'conditions' in node;
const update = (group: DataGridFilterGroup, path: Path, change: (group: DataGridFilterGroup) => DataGridFilterGroup): DataGridFilterGroup => {
    if (path.length === 0) return change(group);
    const [head, ...rest] = path;
    return { ...group, conditions: group.conditions.map((item, index) => (index === head && isGroup(item) ? update(item, rest, change) : item)) };
};
const nodeAt = (group: DataGridFilterGroup, path: Path): Node | undefined => {
    let node: Node | undefined = group;
    for (const index of path) node = node && isGroup(node) ? node.conditions[index] : undefined;
    return node;
};
const depthOf = (group: DataGridFilterGroup): number => 1 + group.conditions.reduce((max, item) => (isGroup(item) ? Math.max(max, depthOf(item)) : max), 0);
const pathOf = (group: DataGridFilterGroup, target: Node, base: number[] = []): number[] | null => {
    for (let index = 0; index < group.conditions.length; index++) {
        const item = group.conditions[index] as Node;
        if (item === target) return [...base, index];
        if (isGroup(item)) {
            const found = pathOf(item, target, [...base, index]);
            if (found) return found;
        }
    }
    return null;
};
const without = (group: DataGridFilterGroup, target: Node): DataGridFilterGroup => ({ ...group, conditions: group.conditions.filter((item) => item !== target).map((item) => (isGroup(item) ? without(item, target) : item)) });
const startsWith = (path: Path, prefix: Path): boolean => prefix.length <= path.length && prefix.every((value, index) => path[index] === value);
const countActive = (group: DataGridFilterGroup): number => group.conditions.reduce((sum, item) => sum + (isGroup(item) ? countActive(item) : isActiveRule({ matchMode: item.matchMode, value: item.value } as never) ? 1 : 0), 0);

/** The shared code of `p-data-grid-filter-builder` and `[pDataGridFilterBuilder]`: the query as a tree, and the edits of it, as the part a custom builder binds to. */
@Directive({
    selector: '[pDataGridFilterBuilder]',
    standalone: true,
    exportAs: 'pDataGridFilterBuilder',
    host: {
        role: 'group',
        '[attr.aria-label]': 'landmark()',
        '[attr.data-active]': 'activeCount() > 0 ? "" : null',
        '[attr.data-disabled]': 'disabled() ? "" : null'
    }
})
export class DataGridFilterBuilderDirective extends DataGridPartBase {
    readonly partName = 'filter-builder';

    /** The columns the builder offers, in this order. All the filterable columns when unset. @group Props */
    readonly fields = input<ReadonlyArray<string> | undefined>(undefined);
    /** How deep groups can nest: 1 allows the root group only. @group Props */
    readonly maxDepth = input(1, { transform: numberAttribute });
    /** The values to choose from, by field. @group Props */
    readonly options = input<Readonly<Record<string, ReadonlyArray<{ label: string; value: unknown }>>> | undefined>(undefined);

    readonly #pending = signal<DataGridFilterGroup | undefined>(undefined);
    readonly #dragged = signal<Path | null>(null);
    readonly #target = signal<Path | null>(null);
    private timer: ReturnType<typeof setTimeout> | null = null;

    readonly disabled = computed(() => this.grid.engine.use('filter') === undefined);
    readonly landmark = computed(() => {
        const labels = this.grid.engine.localeText();
        const grid = this.grid.ariaLabel();
        return grid ? fillText(labels.landmarkFor, { label: labels.filterBuilder ?? '', grid }) : (labels.filterBuilder ?? '');
    });
    /** What the grid holds, or what is typed and not applied yet. */
    readonly query = computed<DataGridFilterGroup>(() => {
        this.grid.filtersTick();
        const pending = this.#pending();
        const held = this.grid.engine.use('filter')?.getFilterQuery() ?? null;
        return ((pending === undefined ? held : pending) as DataGridFilterGroup | null) ?? EMPTY;
    });
    readonly activeCount = computed(() => countActive(this.query()));
    readonly dragged = this.#dragged.asReadonly();
    readonly dropTarget = this.#target.asReadonly();
    readonly columns = computed<ReadonlyArray<DataGridFilterBuilderColumn>>(() => {
        this.grid.columnsTick();
        const list = this.grid.columnList();
        const own = this.fields();
        const chosen = own ? own.flatMap((field) => list.filter((column) => column.field === field)) : list;
        return chosen
            .filter((column) => !isPivotField(column.field) && this.grid.engine.columns.get(column.field)?.def.filterable !== false)
            .map((column) => ({ field: column.field, title: column.header, dataType: this.grid.engine.columns.get(column.field)?.def.dataType as string | undefined }));
    });
    private readonly labels = computed(() => this.grid.engine.localeText());

    isGroup(node: Node): node is DataGridFilterGroup {
        return isGroup(node);
    }

    dataTypeOf(field: string): string | undefined {
        return this.columns().find((column) => column.field === field)?.dataType ?? (this.grid.engine.columns.get(field)?.def.dataType as string | undefined);
    }

    optionsOf(field: string): ReadonlyArray<{ label: string; value: unknown }> {
        return this.options()?.[field] ?? [];
    }

    matchModeOptions(field: string): ReadonlyArray<{ label: string; value: string }> {
        const labels = this.labels().matchModes as Record<string, string>;
        const modes = matchModesFor(this.dataTypeOf(field) as never)
            .filter((mode) => !MODES_WITHOUT_LIST.has(mode))
            .map((mode) => ({ label: labels?.[mode] ?? mode, value: mode as string }));
        return this.optionsOf(field).length === 0 ? modes : modes.filter((mode) => MODES_WITH_OPTIONS.has(mode.value));
    }

    canAddGroup(path: Path): boolean {
        return path.length < this.maxDepth();
    }

    name(key: string, path: Path): string {
        const format = new Intl.NumberFormat(this.grid.engine.getLocale());
        return fillText((this.labels() as unknown as Record<string, string>)[key] as string, { index: path.map((index) => format.format(index + 1)).join('.') });
    }

    setOperator(path: Path, operator: 'and' | 'or'): void {
        this.write(update(this.query(), path, (group) => ({ ...group, operator })));
    }

    addCondition(path: Path, field?: string): void {
        const condition = this.fresh(field);
        if (condition) this.write(update(this.query(), path, (group) => ({ ...group, conditions: [...group.conditions, condition] })));
    }

    addGroup(path: Path, operator: 'and' | 'or' = 'and'): void {
        const condition = this.fresh();
        if (!condition || !this.canAddGroup(path)) return;
        this.write(update(this.query(), path, (group) => ({ ...group, conditions: [...group.conditions, { operator, conditions: [condition] }] })));
    }

    remove(path: Path): void {
        if (path.length === 0) {
            this.clear();
            return;
        }
        const last = path[path.length - 1];
        this.write(update(this.query(), path.slice(0, -1), (group) => ({ ...group, conditions: group.conditions.filter((_, index) => index !== last) })));
    }

    setField(path: Path, field: string): void {
        this.edit(path, () => ({ field, matchMode: this.firstMode(field), value: null }));
    }

    setMatchMode(path: Path, matchMode: string): void {
        this.edit(path, (item) => ({ ...item, matchMode: matchMode as DataGridFilterMatchMode, value: (matchMode === 'between') === Array.isArray(item.value) ? item.value : null }));
    }

    /** Stages a value; the grid filters after `filterDelay`. */
    setValue(path: Path, value: unknown): void {
        const next = this.change(path, (item) => ({ ...item, value }));
        if (!next || this.disabled()) return;
        const delay = this.grid.filterDelay() ?? (this.grid.engine.getDataMode() !== 'client' ? 250 : 0);
        this.clearTimer();
        this.#pending.set(next);
        if (delay <= 0) {
            this.flush();
            return;
        }
        this.timer = setTimeout(() => this.flush(), delay);
    }

    clear(): void {
        this.write(null);
    }

    canMove(path: Path, to: Path): boolean {
        if (path.length === 0 || to.length === 0 || this.disabled()) return false;
        const query = this.query();
        const node = nodeAt(query, path);
        const parentPath = to.slice(0, -1);
        const parent = nodeAt(query, parentPath);
        const index = to[to.length - 1] as number;
        if (!node || !parent || !isGroup(parent) || index < 0 || index > parent.conditions.length || startsWith(parentPath, path) || (isGroup(node) && parentPath.length + depthOf(node) > this.maxDepth())) return false;
        const same = parentPath.length === path.length - 1 && startsWith(path, parentPath);
        const from = path[path.length - 1] as number;
        return !(same && (index === from || index === from + 1));
    }

    /** Moves a node and gives its new path, or null when it cannot move there. */
    move(path: Path, to: Path): Path | null {
        if (!this.canMove(path, to)) return null;
        const query = this.query();
        const node = nodeAt(query, path) as Node;
        const from = path[path.length - 1] as number;
        const at = to[to.length - 1] as number;
        const mark: DataGridFilterGroup = { operator: 'and', conditions: [] };
        const next = without(
            update(
                update(query, path.slice(0, -1), (group) => ({ ...group, conditions: group.conditions.map((item, index) => (index === from ? mark : item)) })),
                to.slice(0, -1),
                (group) => ({
                    ...group,
                    conditions: [...group.conditions.slice(0, at), node, ...group.conditions.slice(at)]
                })
            ),
            mark
        );
        const found = pathOf(next, node);
        this.write(next);
        return found;
    }

    /** The moves a node offers: up, down, out of its group and into a group beside it. */
    moves(path: Path): ReadonlyArray<DataGridFilterBuilderMove> {
        if (path.length === 0) return [];
        const parentPath = path.slice(0, -1);
        const at = path[path.length - 1] as number;
        const siblings = (nodeAt(this.query(), parentPath) as DataGridFilterGroup | undefined)?.conditions ?? [];
        const moves: DataGridFilterBuilderMove[] = [
            { kind: 'up', to: [...parentPath, at - 1] },
            { kind: 'down', to: [...parentPath, at + 2] }
        ];
        if (parentPath.length > 0) moves.push({ kind: 'out', to: [...parentPath.slice(0, -1), (parentPath[parentPath.length - 1] as number) + 1] });
        siblings.forEach((item, index) => {
            if (index !== at && isGroup(item)) moves.push({ kind: 'into', to: [...parentPath, index, item.conditions.length], group: [...parentPath, index] });
        });
        return moves.filter((entry) => this.canMove(path, entry.to));
    }

    start(event: DragEvent, path: Path): void {
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', '');
        }
        this.#dragged.set(path);
    }

    over(event: DragEvent, to: Path): void {
        const dragged = this.#dragged();
        if (!dragged || !this.canMove(dragged, to)) {
            this.setTarget(null);
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        const target = this.#target();
        if (!target || target.length !== to.length || target.some((value, index) => value !== to[index])) this.setTarget(to);
    }

    drop(event: DragEvent): Path | null {
        const dragged = this.#dragged();
        const target = this.#target();
        event.preventDefault();
        this.end();
        return dragged && target ? this.move(dragged, target) : null;
    }

    end(): void {
        if (this.#dragged() === null && this.#target() === null) return;
        this.#dragged.set(null);
        this.#target.set(null);
    }

    /** Applies what is typed. */
    flush(): void {
        const pending = this.#pending();
        if (pending !== undefined) this.write(pending);
    }

    private setTarget(path: Path | null): void {
        if (this.#target() !== path) this.#target.set(path);
    }

    private fresh(field?: string): DataGridFilterCondition | null {
        const chosen = field ?? this.columns()[0]?.field;
        return chosen === undefined ? null : ({ field: chosen, matchMode: this.firstMode(chosen), value: null } as DataGridFilterCondition);
    }

    private firstMode(field: string): DataGridFilterMatchMode {
        return (this.matchModeOptions(field)[0]?.value ?? defaultMatchMode(this.dataTypeOf(field) as never)) as DataGridFilterMatchMode;
    }

    private change(path: Path, change: (item: DataGridFilterCondition) => DataGridFilterCondition): DataGridFilterGroup | null {
        if (path.length === 0) return null;
        const last = path[path.length - 1];
        return update(this.query(), path.slice(0, -1), (group) => ({ ...group, conditions: group.conditions.map((item, index) => (index === last && !isGroup(item) ? change(item) : item)) }));
    }

    private edit(path: Path, change: (item: DataGridFilterCondition) => DataGridFilterCondition): void {
        const next = this.change(path, change);
        if (next) this.write(next);
    }

    private write(query: DataGridFilterGroup | null): void {
        if (this.disabled()) return;
        this.clearTimer();
        this.#pending.set(undefined);
        this.grid.engine.use('filter')?.setFilterQuery(query && query.conditions.length > 0 ? query : null);
    }

    private clearTimer(): void {
        if (this.timer !== null) clearTimeout(this.timer);
        this.timer = null;
    }
}

/** The filter builder: bind controls through `exportAs="pDataGridFilterBuilder"`. @group Components */
@Component({
    selector: 'p-data-grid-filter-builder',
    standalone: true,
    exportAs: 'pDataGridFilterBuilder',
    template: `<ng-content />`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: DataGridFilterBuilderDirective, useExisting: forwardRef(() => DataGridFilterBuilder) }]
})
export class DataGridFilterBuilder extends DataGridFilterBuilderDirective {}

/** The filter builder of the preset: the query as groups of conditions, each with a column, a match mode and a value, with a handle that moves it. @group Components */
@Component({
    selector: 'p-data-grid-filter-builder-ui',
    standalone: true,
    exportAs: 'pDataGridFilterBuilderUI',
    imports: [DataGridFilterBuilder, NgTemplateOutlet, ButtonDirective, DatePicker, InputNumber, InputText, Menu, Select, SelectButton, FormsModule],
    template: `
        <p-data-grid-filter-builder #fb="pDataGridFilterBuilder" [fields]="fields()" [maxDepth]="maxDepth()" [options]="options()">
            <ng-container *ngTemplateOutlet="groupTemplate; context: { $implicit: fb.query(), path: [] }" />
            <p-menu #menu appendTo="body" [model]="moveItems" [popup]="true" />
            <ng-template #groupTemplate let-group let-path="path">
                <div data-scope="datagrid" data-part="filter-builder-group" role="group" class="p-data-grid-filter-builder-group" [attr.aria-label]="path.length === 0 ? null : fb.name('filterBuilderGroup', path)" [attr.data-depth]="path.length">
                    <div data-scope="datagrid" data-part="filter-builder-group-header" class="p-data-grid-filter-builder-group-header">
                        <p-selectbutton
                            optionLabel="label"
                            optionValue="value"
                            size="small"
                            [options]="operators()"
                            [allowEmpty]="false"
                            [ngModel]="group.operator"
                            [ariaLabel]="labels().filterBuilderJoin"
                            [disabled]="fb.disabled()"
                            (ngModelChange)="fb.setOperator(path, $event)"
                        />
                        @if (path.length > 0) {
                            <button
                                pButton
                                type="button"
                                data-scope="datagrid"
                                data-part="filter-builder-remove-group"
                                severity="secondary"
                                size="small"
                                class="p-data-grid-filter-builder-remove-group"
                                [text]="true"
                                (click)="remove(fb, path, $event)"
                            >
                                <svg data-p-icon="times" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-times">
                                    <path
                                        d="M14.4199 4.51962C14.7128 4.22696 15.1876 4.22685 15.4805 4.51962C15.7731 4.81246 15.7731 5.28732 15.4805 5.58016L11.0606 10L15.4805 14.4199C15.773 14.7129 15.7732 15.1877 15.4805 15.4805C15.1877 15.7732 14.7128 15.773 14.4199 15.4805L10 11.0606L5.58014 15.4805C5.2873 15.7731 4.81245 15.7731 4.5196 15.4805C4.22682 15.1876 4.22692 14.7128 4.5196 14.4199L8.93949 10L4.5196 5.58016C4.22676 5.28727 4.22673 4.8125 4.5196 4.51962C4.81248 4.22677 5.28726 4.22678 5.58014 4.51962L10 8.93951L14.4199 4.51962Z"
                                        fill="currentColor"
                                    ></path>
                                </svg>
                                {{ fb.name('filterBuilderRemoveGroup', path) }}
                            </button>
                        }
                    </div>
                    @if (group.conditions.length > 0) {
                        <ul data-scope="datagrid" data-part="filter-builder-list" class="p-data-grid-filter-builder-list">
                            @for (item of group.conditions; track $index; let at = $index; let last = $last) {
                                <li
                                    data-scope="datagrid"
                                    data-part="filter-builder-item"
                                    class="p-data-grid-filter-builder-item"
                                    [attr.data-drop]="dropAt(fb, path, at, last)"
                                    [attr.data-dragging]="isDragged(fb, path.concat(at)) ? '' : null"
                                    (dragover)="dragOver($event, fb, path, at)"
                                    (drop)="dropped($event, fb)"
                                >
                                    <button
                                        pButton
                                        type="button"
                                        data-scope="datagrid"
                                        data-part="filter-builder-handle"
                                        severity="secondary"
                                        size="small"
                                        draggable="true"
                                        aria-haspopup="menu"
                                        class="p-data-grid-filter-builder-handle"
                                        [text]="true"
                                        [disabled]="fb.moves(path.concat(at)).length === 0"
                                        [attr.data-path]="path.concat(at).join('.')"
                                        [attr.aria-label]="fb.name(fb.isGroup(item) ? 'filterBuilderMoveGroup' : 'filterBuilderMove', path.concat(at))"
                                        (click)="openMoves($event, fb, path.concat(at), menu)"
                                        (dragstart)="dragStart($event, fb, path.concat(at))"
                                        (dragend)="fb.end()"
                                    >
                                        <svg data-p-icon="grip-vertical" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-grip-vertical">
                                            <path
                                                d="M6.5 15.25C7.46421 15.25 8.25 16.0358 8.25 17C8.25 17.9642 7.46421 18.75 6.5 18.75C5.53579 18.75 4.75 17.9642 4.75 17C4.75 16.0358 5.53579 15.25 6.5 15.25ZM13.5 15.25C14.4642 15.25 15.25 16.0358 15.25 17C15.25 17.9642 14.4642 18.75 13.5 18.75C12.5358 18.75 11.75 17.9642 11.75 17C11.75 16.0358 12.5358 15.25 13.5 15.25ZM6.5 8.25C7.46421 8.25 8.25 9.03579 8.25 10C8.25 10.9642 7.46421 11.75 6.5 11.75C5.53579 11.75 4.75 10.9642 4.75 10C4.75 9.03579 5.53579 8.25 6.5 8.25ZM13.5 8.25C14.4642 8.25 15.25 9.03579 15.25 10C15.25 10.9642 14.4642 11.75 13.5 11.75C12.5358 11.75 11.75 10.9642 11.75 10C11.75 9.03579 12.5358 8.25 13.5 8.25ZM6.5 1.25C7.46421 1.25 8.25 2.03579 8.25 3C8.25 3.96421 7.46421 4.75 6.5 4.75C5.53579 4.75 4.75 3.96421 4.75 3C4.75 2.03579 5.53579 1.25 6.5 1.25ZM13.5 1.25C14.4642 1.25 15.25 2.03579 15.25 3C15.25 3.96421 14.4642 4.75 13.5 4.75C12.5358 4.75 11.75 3.96421 11.75 3C11.75 2.03579 12.5358 1.25 13.5 1.25Z"
                                                fill="currentColor"
                                            ></path>
                                        </svg>
                                    </button>
                                    @if (fb.isGroup(item)) {
                                        <ng-container *ngTemplateOutlet="groupTemplate; context: { $implicit: item, path: path.concat(at) }" />
                                    } @else {
                                        <div
                                            data-scope="datagrid"
                                            data-part="filter-builder-condition"
                                            role="group"
                                            class="p-data-grid-filter-builder-condition"
                                            [attr.aria-label]="fb.name('filterBuilderCondition', path.concat(at))"
                                            [attr.data-field]="item.field"
                                        >
                                            <p-select
                                                optionLabel="title"
                                                optionValue="field"
                                                size="small"
                                                appendTo="body"
                                                [fluid]="true"
                                                [options]="fb.columns()"
                                                [ngModel]="item.field"
                                                [ariaLabel]="fb.name('filterBuilderField', path.concat(at))"
                                                (ngModelChange)="fb.setField(path.concat(at), $event)"
                                            />
                                            <p-select
                                                optionLabel="label"
                                                optionValue="value"
                                                size="small"
                                                appendTo="body"
                                                [fluid]="true"
                                                [options]="fb.matchModeOptions(item.field)"
                                                [ngModel]="item.matchMode"
                                                [ariaLabel]="fb.name('filterBuilderMatchMode', path.concat(at))"
                                                (ngModelChange)="fb.setMatchMode(path.concat(at), $event)"
                                            />
                                            <div data-scope="datagrid" data-part="filter-builder-value" class="p-data-grid-filter-builder-value">
                                                @if (!noValue(item.matchMode)) {
                                                    @for (slot of item.matchMode === 'between' ? slots : single; track slot) {
                                                        @switch (kind(fb, item.field)) {
                                                            @case ('number') {
                                                                <p-inputnumber
                                                                    size="small"
                                                                    [fluid]="true"
                                                                    [ngModel]="valueOf(item.value, slot)"
                                                                    [ariaLabel]="fb.name('filterBuilderValue', path.concat(at))"
                                                                    [maxFractionDigits]="4"
                                                                    (ngModelChange)="fb.setValue(path.concat(at), withValue(item.value, slot, $event))"
                                                                />
                                                            }
                                                            @case ('date') {
                                                                <p-datepicker
                                                                    size="small"
                                                                    appendTo="body"
                                                                    [fluid]="true"
                                                                    [ngModel]="valueOf(item.value, slot)"
                                                                    [ariaLabel]="fb.name('filterBuilderValue', path.concat(at))"
                                                                    (ngModelChange)="fb.setValue(path.concat(at), withValue(item.value, slot, $event))"
                                                                />
                                                            }
                                                            @case ('boolean') {
                                                                <p-select
                                                                    size="small"
                                                                    optionLabel="label"
                                                                    optionValue="value"
                                                                    appendTo="body"
                                                                    [fluid]="true"
                                                                    [options]="booleans()"
                                                                    [ngModel]="item.value"
                                                                    [ariaLabel]="fb.name('filterBuilderValue', path.concat(at))"
                                                                    (ngModelChange)="fb.setValue(path.concat(at), $event)"
                                                                />
                                                            }
                                                            @case ('options') {
                                                                <p-select
                                                                    size="small"
                                                                    optionLabel="label"
                                                                    optionValue="value"
                                                                    appendTo="body"
                                                                    [fluid]="true"
                                                                    [options]="fb.optionsOf(item.field)"
                                                                    [filter]="fb.optionsOf(item.field).length > 8"
                                                                    [ngModel]="item.value"
                                                                    [ariaLabel]="fb.name('filterBuilderValue', path.concat(at))"
                                                                    (ngModelChange)="fb.setValue(path.concat(at), $event)"
                                                                />
                                                            }
                                                            @default {
                                                                <input
                                                                    pInputText
                                                                    type="text"
                                                                    [value]="valueOf(item.value, slot) ?? ''"
                                                                    [attr.aria-label]="fb.name('filterBuilderValue', path.concat(at))"
                                                                    (input)="fb.setValue(path.concat(at), withValue(item.value, slot, $any($event.target).value))"
                                                                />
                                                            }
                                                        }
                                                    }
                                                }
                                            </div>
                                            <button
                                                pButton
                                                type="button"
                                                data-scope="datagrid"
                                                data-part="filter-builder-remove"
                                                severity="secondary"
                                                size="small"
                                                class="p-data-grid-filter-builder-remove"
                                                [rounded]="true"
                                                [text]="true"
                                                [attr.aria-label]="fb.name('filterBuilderRemove', path.concat(at))"
                                                (click)="remove(fb, path.concat(at), $event)"
                                            >
                                                <svg data-p-icon="times" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-times">
                                                    <path
                                                        d="M14.4199 4.51962C14.7128 4.22696 15.1876 4.22685 15.4805 4.51962C15.7731 4.81246 15.7731 5.28732 15.4805 5.58016L11.0606 10L15.4805 14.4199C15.773 14.7129 15.7732 15.1877 15.4805 15.4805C15.1877 15.7732 14.7128 15.773 14.4199 15.4805L10 11.0606L5.58014 15.4805C5.2873 15.7731 4.81245 15.7731 4.5196 15.4805C4.22682 15.1876 4.22692 14.7128 4.5196 14.4199L8.93949 10L4.5196 5.58016C4.22676 5.28727 4.22673 4.8125 4.5196 4.51962C4.81248 4.22677 5.28726 4.22678 5.58014 4.51962L10 8.93951L14.4199 4.51962Z"
                                                        fill="currentColor"
                                                    ></path>
                                                </svg>
                                            </button>
                                        </div>
                                    }
                                </li>
                            }
                        </ul>
                    } @else if (path.length > 0) {
                        <p data-scope="datagrid" data-part="filter-builder-empty" class="p-data-grid-filter-builder-empty" [attr.data-drop]="dropInto(fb, path)" (dragover)="fb.over($event, path.concat(0))" (drop)="dropped($event, fb)">
                            {{ labels().filterBuilderEmpty }}
                        </p>
                    }
                    <div data-scope="datagrid" data-part="filter-builder-group-footer" class="p-data-grid-filter-builder-group-footer">
                        <button
                            pButton
                            type="button"
                            data-scope="datagrid"
                            data-part="filter-builder-add"
                            severity="secondary"
                            size="small"
                            class="p-data-grid-filter-builder-add"
                            [text]="true"
                            [disabled]="fb.disabled() || fb.columns().length === 0"
                            (click)="add($event, fb, path, false)"
                        >
                            <svg data-p-icon="plus" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-plus">
                                <path
                                    d="M10 2.25C10.4142 2.25 10.75 2.58579 10.75 3V9.25H17C17.4142 9.25 17.75 9.58579 17.75 10C17.75 10.4142 17.4142 10.75 17 10.75H10.75V17C10.75 17.4142 10.4142 17.75 10 17.75C9.58579 17.75 9.25 17.4142 9.25 17V10.75H3C2.58579 10.75 2.25 10.4142 2.25 10C2.25 9.58579 2.58579 9.25 3 9.25H9.25V3C9.25 2.58579 9.58579 2.25 10 2.25Z"
                                    fill="currentColor"
                                ></path>
                            </svg>
                            {{ labels().filterBuilderAddCondition }}
                        </button>
                        @if (fb.canAddGroup(path)) {
                            <button
                                pButton
                                type="button"
                                data-scope="datagrid"
                                data-part="filter-builder-add-group"
                                severity="secondary"
                                size="small"
                                class="p-data-grid-filter-builder-add-group"
                                [text]="true"
                                [disabled]="fb.disabled() || fb.columns().length === 0"
                                (click)="add($event, fb, path, true)"
                            >
                                <svg data-p-icon="plus" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-plus">
                                    <path
                                        d="M10 2.25C10.4142 2.25 10.75 2.58579 10.75 3V9.25H17C17.4142 9.25 17.75 9.58579 17.75 10C17.75 10.4142 17.4142 10.75 17 10.75H10.75V17C10.75 17.4142 10.4142 17.75 10 17.75C9.58579 17.75 9.25 17.4142 9.25 17V10.75H3C2.58579 10.75 2.25 10.4142 2.25 10C2.25 9.58579 2.58579 9.25 3 9.25H9.25V3C9.25 2.58579 9.58579 2.25 10 2.25Z"
                                        fill="currentColor"
                                    ></path>
                                </svg>
                                {{ labels().filterBuilderAddGroup }}
                            </button>
                        }
                    </div>
                </div>
            </ng-template>
        </p-data-grid-filter-builder>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'filter-builder-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-filter-builder-ui' }
})
export class DataGridFilterBuilderUI {
    /** The columns the builder offers, in this order. All the filterable columns when unset. @group Props */
    readonly fields = input<ReadonlyArray<string> | undefined>(undefined);
    /** How deep groups can nest: 1 allows the root group only. @group Props */
    readonly maxDepth = input(1, { transform: numberAttribute });
    /** The values to choose from, by field. @group Props */
    readonly options = input<Readonly<Record<string, ReadonlyArray<{ label: string; value: unknown }>>> | undefined>(undefined);

    private readonly grid = inject(DATA_GRID_CONTEXT);
    private readonly injector = inject(Injector);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    protected moveItems: Array<{ label: string; command: () => void }> = [];
    protected readonly slots = [0, 1];
    protected readonly single = [-1];
    protected readonly labels = computed(() => this.grid.engine.localeText());
    protected readonly operators = computed(() => [
        { label: this.labels().filterBuilderAnd, value: 'and' },
        { label: this.labels().filterBuilderOr, value: 'or' }
    ]);
    protected readonly booleans = computed(() => [
        { label: this.labels().booleanTrue ?? 'Yes', value: true },
        { label: this.labels().booleanFalse ?? 'No', value: false }
    ]);

    protected kind(fb: DataGridFilterBuilderDirective, field: string): 'number' | 'date' | 'boolean' | 'options' | 'text' {
        const type = fb.dataTypeOf(field);
        return fb.optionsOf(field).length > 0 ? 'options' : type === 'number' || type === 'numeric' || type === 'bigint' ? 'number' : type === 'date' ? 'date' : type === 'boolean' ? 'boolean' : 'text';
    }

    protected noValue(mode: string): boolean {
        return NO_VALUE.has(mode);
    }

    protected valueOf(value: unknown, slot: number): unknown {
        return slot < 0 ? (Array.isArray(value) ? value[0] : value) : Array.isArray(value) ? value[slot] : null;
    }

    protected withValue(value: unknown, slot: number, next: unknown): unknown {
        if (slot < 0) return next;
        const list = Array.isArray(value) ? [...value] : [null, null];
        list[slot] = next;
        return list;
    }

    protected add(event: Event, fb: DataGridFilterBuilderDirective, path: Path, group: boolean): void {
        const section = (event.currentTarget as HTMLElement).closest<HTMLElement>('[data-part="filter-builder-group"]');
        if (group) fb.addGroup(path);
        else fb.addCondition(path);
        afterNextRender(() => section?.querySelector<HTMLElement>(':scope > [data-part="filter-builder-list"] > li:last-child')?.querySelector<HTMLElement>('[data-part="filter-builder-condition"] :is(input, [role="combobox"])')?.focus(), {
            injector: this.injector
        });
    }

    protected openMoves(event: Event, fb: DataGridFilterBuilderDirective, path: Path, menu: Menu): void {
        const labels = this.labels();
        const text = { up: labels.filterBuilderMoveUp, down: labels.filterBuilderMoveDown, out: labels.filterBuilderMoveOut } as Record<string, string>;
        this.moveItems = fb.moves(path).map((entry) => ({
            label: entry.kind === 'into' ? fb.name('filterBuilderMoveInto', entry.group as Path) : (text[entry.kind] as string),
            command: () => this.focusHandle(fb.move(path, entry.to))
        }));
        menu.toggle(event);
    }

    protected dragStart(event: DragEvent, fb: DataGridFilterBuilderDirective, path: Path): void {
        const item = (event.currentTarget as HTMLElement).closest('li');
        if (item && event.dataTransfer) event.dataTransfer.setDragImage(item, 16, 16);
        fb.start(event, path);
    }

    protected dragOver(event: DragEvent, fb: DataGridFilterBuilderDirective, path: Path, at: number): void {
        const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
        fb.over(event, [...path, event.clientY < box.top + box.height / 2 ? at : at + 1]);
    }

    protected dropped(event: DragEvent, fb: DataGridFilterBuilderDirective): void {
        this.focusHandle(fb.drop(event));
    }

    protected isDragged(fb: DataGridFilterBuilderDirective, path: Path): boolean {
        const dragged = fb.dragged();
        return dragged !== null && dragged.join('.') === path.join('.');
    }

    protected dropAt(fb: DataGridFilterBuilderDirective, path: Path, at: number, last: boolean): 'before' | 'after' | null {
        const target = fb.dropTarget();
        if (!target || target.length !== path.length + 1 || path.some((value, index) => target[index] !== value)) return null;
        return target[path.length] === at ? 'before' : last && target[path.length] === at + 1 ? 'after' : null;
    }

    protected dropInto(fb: DataGridFilterBuilderDirective, path: Path): 'inside' | null {
        const target = fb.dropTarget();
        return target && target.join('.') === [...path, 0].join('.') ? 'inside' : null;
    }

    protected remove(fb: DataGridFilterBuilderDirective, path: Path, event: Event): void {
        const button = event.currentTarget as HTMLElement;
        const section = button.closest<HTMLElement>('[data-part="filter-builder-group"]');
        const target = button.dataset['part'] === 'filter-builder-remove-group' ? (section?.parentElement?.closest<HTMLElement>('[data-part="filter-builder-group"]') ?? null) : section;
        fb.remove(path);
        afterNextRender(() => target?.querySelector<HTMLElement>(':scope > [data-part="filter-builder-group-footer"] > [data-part="filter-builder-add"]')?.focus(), { injector: this.injector });
    }

    private focusHandle(path: Path | null): void {
        if (path) afterNextRender(() => this.host.querySelector<HTMLElement>(`[data-part="filter-builder-handle"][data-path="${path.join('.')}"]`)?.focus(), { injector: this.injector });
    }
}

/** The filter builder as a tag. */
export const DataGridFilterBuilderParts = [DataGridFilterBuilder] as const;

/** The filter builder as an attribute directive. */
export const DataGridFilterBuilderPrimitive = [DataGridFilterBuilderDirective] as const;

/** The UI part of the filter builder. */
export const DataGridFilterBuilderUIParts = [DataGridFilterBuilderUI] as const;
