import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesTreeTreeEditingDemo } from '../../demos/features-tree-tree-editing-demo';
import { DgFeaturesTreeTreeSelectionDemo } from '../../demos/features-tree-tree-selection-demo';
import { DgFeaturesTreeTreeSortDemo } from '../../demos/features-tree-tree-sort-demo';
import { DgFeaturesTreeTreeColumnsDemo } from '../../demos/features-tree-tree-columns-demo';

@Component({
    selector: 'dg-tree-with-features-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesTreeTreeEditingDemo, DgFeaturesTreeTreeSelectionDemo, DgFeaturesTreeTreeSortDemo, DgFeaturesTreeTreeColumnsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Editing, selection, sorting, column groups, footers, frozen columns, resizing and reordering work in a tree as in a flat list. The demos use one budget: departments hold teams, and teams hold budget lines.</p>
            <h3 id="with-features-editing">Editing</h3>
            <p>
                <i>editMode</i> takes <i>cell</i> or <i>row</i>. <i>cellEditable</i> decides by row, so only the lines are editable; a team and a department show the sum of what is under them. Double click a Planned amount, type a number and press
                Enter, or choose "A row" and Edit a line.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tree-editing-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="with-features-selection">Selection</h3>
            <p>A click on a row selects it. A selection part in the first column gives a checkbox that takes the descendants with it, or a radio button in single mode.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tree-selection-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="with-features-sorting-by-several-columns">Sorting by several columns</h3>
            <p><i>[(sort)]</i> starts the tree sorted and holds the sort. Every node sorts its own children.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tree-sort-demo />
        </div>
        <app-code [code]="demo2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="with-features-column-groups-totals-and-frozen-columns">Column groups, totals and frozen columns</h3>
            <p>
                The Line column is frozen, the two column groups can be dragged and resized, and the footer adds up the departments. A column with <i>aggregate</i> keeps such totals itself; see
                <a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a>.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-tree-columns-demo />
        </div>
        <app-code [code]="demo3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="with-features-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/tree'" fragment="selection" class="doc-link">Pagination and selection</a></li>
                <li><a [routerLink]="'/datagrid/tree'" fragment="sort-filter" class="doc-link">Sorting and filtering</a></li>
                <li><a [routerLink]="'/datagrid/row-reorder'" fragment="trees" class="doc-link">Moving nodes</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgTreeWithFeaturesDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRowEditEvent, DataGridRowToggleIconsUI, editingPlugin, treePlugin } from '@openng/optimus-ui/datagrid';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { type BudgetLine, createBudget, rollUpBudget } from '../data/budget';

type EditMode = 'cell' | 'row';

@Component({
    selector: 'data-grid-tree-editing-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, FormsModule, SelectButton],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <span id="tree-edit-mode">Edit</span>
            <p-selectbutton class="[--p-togglebutton-color:light-dark(var(--p-surface-600),var(--p-surface-300))]" [options]="modes" optionLabel="label" optionValue="value" [allowEmpty]="false" [(ngModel)]="mode" ariaLabelledBy="tree-edit-mode" />
        </div>
        <p-data-grid-root [data]="rows()" dataKey="id" [plugins]="plugins" ariaLabel="Budget with editable lines" [editMode]="mode()" [cellEditable]="editable" (cellEdit)="onCellEdit($event)" (rowEditSave)="onRowEditSave($event)">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="160" [editable]="true"><p-data-grid-thead-title>Line</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [flex]="1" [minWidth]="110" [editable]="true"><p-data-grid-thead-title>Owner</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="planned" dataType="number" [width]="100" [editable]="true"><p-data-grid-thead-title>Planned</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="spent" dataType="number" [width]="100" [editable]="true"><p-data-grid-thead-title>Spent</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="actions" [width]="130" [hidden]="mode() === 'cell'"><p-data-grid-thead-title>Actions</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows()">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    <p-data-grid-cell-editor />
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="owner"><p-data-grid-cell-editor /></p-data-grid-cell>
                            <p-data-grid-cell field="planned">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display #planned="pDataGridCellEditorDisplay" field="planned">{{ money(planned.value()) }}</p-data-grid-cell-editor-display>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="spent">
                                <p-data-grid-cell-editor>
                                    <p-data-grid-cell-editor-display #spent="pDataGridCellEditorDisplay" field="spent">{{ money(spent.value()) }}</p-data-grid-cell-editor-display>
                                </p-data-grid-cell-editor>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="actions"><p-data-grid-row-editor /></p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeEditingDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 2 }), editingPlugin()];
    readonly rows = signal<BudgetLine[]>(createBudget());
    readonly mode = signal<EditMode>('cell');
    readonly modes: { label: string; value: EditMode }[] = [
        { label: 'A cell', value: 'cell' },
        { label: 'A row', value: 'row' }
    ];
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
    readonly editable = (row: BudgetLine, field: string) => row.kind === 'line' || field === 'name' || field === 'owner';

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => rollUpBudget(applyCellChanges(rows, event.changes, 'id')));
    }

    onRowEditSave(event: DataGridRowEditEvent): void {
        const saved = event.newData as BudgetLine;

        this.rows.update((rows) => rollUpBudget(rows.map((row) => (row.id === event.key ? saved : row))));
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridRowToggleIconsUI, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, treePlugin } from '@openng/optimus-ui/datagrid';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { type BudgetLine, createBudget } from '../data/budget';

type Mode = 'row' | 'checkbox' | 'radio';

@Component({
    selector: 'data-grid-tree-selection-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSelectionCheckboxUI, DataGridParts, FormsModule, SelectButton],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span id="tree-selection-mode">Select with</span>
            <p-selectbutton
                class="[--p-togglebutton-color:light-dark(var(--p-surface-600),var(--p-surface-300))]"
                [options]="modes"
                optionLabel="label"
                optionValue="value"
                [allowEmpty]="false"
                [ngModel]="mode()"
                (ngModelChange)="setMode($event)"
                ariaLabelledBy="tree-selection-mode"
            />
            <span class="status ms-auto" role="status">{{ count() }} selected</span>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Budget, selectable" [selectionMode]="mode() === 'checkbox' ? 'multiple' : 'single'" [(selection)]="selected">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @if (mode() !== 'row') {
                                <p-data-grid-thead-cell field="select" [width]="52">
                                    @if (mode() === 'checkbox') {
                                        <p-data-grid-selection-checkbox-ui />
                                    }
                                </p-data-grid-thead-cell>
                            }
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="180"><p-data-grid-thead-title>Line</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Owner</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="planned" dataType="number" [width]="110" [valueFormatter]="money"><p-data-grid-thead-title>Planned</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            @if (mode() !== 'row') {
                                <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                            }
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="owner" />
                            <p-data-grid-cell field="planned" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeSelectionDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 1 })];
    readonly rows: BudgetLine[] = createBudget();
    readonly modes: { label: string; value: Mode }[] = [
        { label: 'One row', value: 'row' },
        { label: 'Checkbox', value: 'checkbox' },
        { label: 'Radio', value: 'radio' }
    ];
    readonly mode = signal<Mode>('checkbox');
    readonly selected = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly count = computed(() => (this.selected().all ? this.rows.length - this.selected().keys.size : this.selected().keys.size));
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

    setMode(mode: Mode): void {
        this.selected.set(EMPTY_SELECTION);
        this.mode.set(mode);
    }
}`
    };
    readonly demo2: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, DataGridSortIconsUI, type DataGridSortMeta, treePlugin } from '@openng/optimus-ui/datagrid';
import { type BudgetLine, createBudget } from '../data/budget';

@Component({
    selector: 'data-grid-tree-sort-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSortIconsUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Budget, sorted inside every node" [(sort)]="sort" [removableSort]="true">
            <p-data-grid-table-container [style.height.px]="380">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.number ? 'number' : 'string'" [flex]="column.flex" [minWidth]="column.minWidth" [valueFormatter]="column.number ? money : undefined">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="planned" />
                            <p-data-grid-cell field="spent" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeSortDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 2 })];
    readonly rows: BudgetLine[] = createBudget();
    readonly columns = [
        { field: 'name', title: 'Line', flex: 2, minWidth: 170, number: false },
        { field: 'status', title: 'Status', flex: 1, minWidth: 130, number: false },
        { field: 'planned', title: 'Planned', flex: 1, minWidth: 110, number: true },
        { field: 'spent', title: 'Spent', flex: 1, minWidth: 130, number: true }
    ];
    readonly sort = signal<readonly DataGridSortMeta[] | undefined>([
        { field: 'status', order: 1 },
        { field: 'spent', order: -1 }
    ]);
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}`
    };
    readonly demo3: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { columnReorderPlugin, columnResizePlugin, DataGridParts, DataGridRowToggleIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { type BudgetLine, createBudget } from '../data/budget';

@Component({
    selector: 'data-grid-tree-columns-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Budget by department" [resizableColumns]="true" columnResizeMode="expand" [reorderableColumns]="true">
            <p-data-grid-table-container [style.height.px]="420">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell aria-label="Line" />
                            <p-data-grid-column-group-cell [colSpan]="2">
                                Ownership
                                <p-data-grid-column-resizer />
                            </p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3">
                                Budget
                                <p-data-grid-column-resizer />
                            </p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="260" frozen="start" [reorderable]="false">
                                <p-data-grid-thead-title>Line</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [width]="190">
                                <p-data-grid-thead-title>Owner</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="140">
                                <p-data-grid-thead-title>Status</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="planned" dataType="number" [width]="170" [valueFormatter]="money">
                                <p-data-grid-thead-title>Planned</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="spent" dataType="number" [width]="170" [valueFormatter]="money">
                                <p-data-grid-thead-title>Spent</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="remaining" dataType="number" [width]="170" [valueFormatter]="money">
                                <p-data-grid-thead-title>Remaining</p-data-grid-thead-title>
                                <p-data-grid-column-resizer />
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="owner" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="planned" />
                            <p-data-grid-cell field="spent" />
                            <p-data-grid-cell field="remaining" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                    <p-data-grid-tfoot>
                        <p-data-grid-tfoot-row>
                            <p-data-grid-tfoot-cell field="name">All departments</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="planned">{{ money(totals.planned) }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="spent">{{ money(totals.spent) }}</p-data-grid-tfoot-cell>
                            <p-data-grid-tfoot-cell field="remaining">{{ money(totals.planned - totals.spent) }}</p-data-grid-tfoot-cell>
                        </p-data-grid-tfoot-row>
                    </p-data-grid-tfoot>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class TreeColumnsDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 1 }), columnResizePlugin(), columnReorderPlugin()];
    readonly rows: BudgetLine[] = createBudget();
    readonly totals = this.rows.filter((row) => row.kind === 'department').reduce((sum, row) => ({ planned: sum.planned + row.planned, spent: sum.spent + row.spent }), { planned: 0, spent: 0 });
    readonly money = (value: unknown) => Number(value).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}`
    };
}
