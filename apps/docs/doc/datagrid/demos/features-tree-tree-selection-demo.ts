import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridRowToggleIconsUI, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION, treePlugin } from '@openng/optimus-ui/datagrid';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { type BudgetLine, createBudget } from '../data/budget';

type Mode = 'row' | 'checkbox' | 'radio';

@Component({
    selector: 'data-grid-tree-selection-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSelectionCheckboxUI, DataGridParts, FormsModule, SelectButton],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesTreeTreeSelectionDemo {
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
}
