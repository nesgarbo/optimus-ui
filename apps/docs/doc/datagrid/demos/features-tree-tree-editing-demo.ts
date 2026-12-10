import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridParts, type DataGridRowEditEvent, DataGridRowToggleIconsUI, editingPlugin, treePlugin } from '@openng/optimus-ui/datagrid';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { type BudgetLine, createBudget, rollUpBudget } from '../data/budget';

type EditMode = 'cell' | 'row';

@Component({
    selector: 'data-grid-tree-editing-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts, FormsModule, SelectButton],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreeTreeEditingDemo {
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
}
