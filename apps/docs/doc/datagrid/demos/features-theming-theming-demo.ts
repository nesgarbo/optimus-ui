import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridGroupLabelUI, DataGridParts, DataGridSelectionCheckboxUI, DataGridSortIconsUI, editingPlugin, flashPlugin, groupPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-theming-demo',
    imports: [DataGridGroupLabelUI, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridParts, FormsModule, ButtonDirective, RadioButton],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3 mb-3" role="radiogroup" aria-label="Theme">
            @for (option of themes; track option.value) {
                <label class="flex items-center gap-2"><p-radiobutton name="theme" [value]="option.value" [ngModel]="theme()" (ngModelChange)="theme.set($event)" /> {{ option.label }}</label>
            }
            <button pButton severity="contrast" type="button" (click)="update()">Change ten prices</button>
        </div>
        <div [class]="theme()">
            <p-data-grid-root
                #grid="pDataGrid"
                [data]="rows()"
                dataKey="id"
                [plugins]="plugins"
                ariaLabel="Products with a theme"
                (cellEdit)="onCellEdit($event)"
                selectionMode="multiple"
                editMode="cell"
                [validate]="validate"
                [groupRowsBy]="['category']"
                [stripedRows]="true"
                [rowHover]="true"
                [prepareKeys]="true"
                [rowHeight]="rowHeight()"
            >
                <p-data-grid-table-container [style.height.px]="380">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="select" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150" [editable]="true">
                                    <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                    <p-data-grid-sort><p-data-grid-thead-title>Category</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="130" [editable]="true" aggregate="sum">
                                    <p-data-grid-sort><p-data-grid-thead-title>Price</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="130">
                                    <p-data-grid-sort><p-data-grid-thead-title>Quantity</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef>
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('select') {
                                            <p-data-grid-cell [field]="field"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                        }
                                        @case ('name') {
                                            <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="name" /></p-data-grid-cell>
                                        }
                                        @case ('price') {
                                            <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="price" /></p-data-grid-cell>
                                        }
                                        @default {
                                            <p-data-grid-cell [field]="field" />
                                        }
                                    }
                                }
                            </p-data-grid-row>
                            <ng-template pDataGridGroupRowDef>
                                <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                            </ng-template>
                        </p-data-grid-tbody>
                        <p-data-grid-footer-row>Total</p-data-grid-footer-row>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </div>
    `,
    styles: `
        .ledger {
            --p-data-grid-surface: #fbf8ef;
            --p-data-grid-border-color: #cdbf9a;
            --p-data-grid-input-border-color: #8c7a4e;
            --p-data-grid-border-radius: 0;
            --p-data-grid-text-color: #2b2618;
            --p-data-grid-muted-text-color: #6b6247;
            --p-data-grid-header-background: #e9e0c4;
            --p-data-grid-header-text-color: #2b2618;
            --p-data-grid-row-background: #fbf8ef;
            --p-data-grid-row-hover-background: #f1e9cf;
            --p-data-grid-row-striped-background: #f5f0de;
            --p-data-grid-row-selected-background: #cfe3c4;
            --p-data-grid-row-selected-text-color: #1c3a12;
            --p-data-grid-group-background: #e3d9b8;
            --p-data-grid-footer-background: #d8cca6;
            --p-data-grid-detail-background: #f1ebd6;
            --p-data-grid-focus-ring-color: #2f6b1f;
            --p-data-grid-focus-ring-width: 3px;
            --p-data-grid-focus-ring-offset: -3px;
            --p-data-grid-range-border-color: #2f6b1f;
            --p-data-grid-invalid-color: #b3261e;
            --p-data-grid-invalid-text-color: #8c1d18;
            --p-data-grid-cell-padding: 0 1rem;
            --p-data-grid-motion-duration: 200ms;
            --p-data-grid-motion-fade-duration: 120ms;
            --p-data-grid-skeleton-background: #e3d9b8;
            --p-data-grid-flash-duration: 1200ms;
            --p-data-grid-flash-color: #d9a400;
            --p-data-grid-flash-up-color: #2f8f2f;
            --p-data-grid-flash-down-color: #b3261e;
        }

        .night {
            --p-data-grid-surface: #101722;
            --p-data-grid-border-color: #2a3647;
            --p-data-grid-input-border-color: #5a6b86;
            --p-data-grid-border-radius: 10px;
            --p-data-grid-text-color: #dbe4f0;
            --p-data-grid-muted-text-color: #8fa0b8;
            --p-data-grid-header-background: #172131;
            --p-data-grid-header-text-color: #f1f5fb;
            --p-data-grid-row-background: #101722;
            --p-data-grid-row-hover-background: #1a2638;
            --p-data-grid-row-striped-background: #131c2a;
            --p-data-grid-row-selected-background: #1f3a63;
            --p-data-grid-row-selected-text-color: #ffffff;
            --p-data-grid-group-background: #1b2a40;
            --p-data-grid-footer-background: #223552;
            --p-data-grid-detail-background: #131c2a;
            --p-data-grid-focus-ring-color: #7db4ff;
            --p-data-grid-focus-ring-width: 2px;
            --p-data-grid-focus-ring-offset: -2px;
            --p-data-grid-range-border-color: #7db4ff;
            --p-data-grid-invalid-color: #ff7a70;
            --p-data-grid-invalid-text-color: #ffb3ad;
            --p-data-grid-cell-padding: 0 0.75rem;
            --p-data-grid-motion-duration: 350ms;
            --p-data-grid-motion-fade-duration: 200ms;
            --p-data-grid-skeleton-background: #223552;
            --p-data-grid-flash-duration: 700ms;
            --p-data-grid-flash-color: #ffd166;
            --p-data-grid-flash-up-color: #5ee08a;
            --p-data-grid-flash-down-color: #ff7a70;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesThemingThemingDemo {
    readonly plugins = [editingPlugin(), groupPlugin({ aggregations: { price: 'sum' }, defaultExpandedDepth: 1 }), liveDataPlugin(), flashPlugin()];
    readonly rows = signal<Product[]>(createProducts(2000));
    readonly theme = signal<'default' | 'ledger' | 'night'>('default');
    readonly rowHeight = computed(() => ({ default: 40, ledger: 36, night: 44 })[this.theme()]);
    readonly themes = [
        { value: 'default' as const, label: 'PrimeOne default' },
        { value: 'ledger' as const, label: 'Ledger' },
        { value: 'night' as const, label: 'Night' }
    ];
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => (field === 'price' && (value as number) < 0 ? 'The price cannot be negative' : null);
    private readonly visible = this.rows()
        .filter((row) => row.category === 'Accessories')
        .slice(0, 10)
        .map((row) => row.id);
    private step = 0;

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }

    update(): void {
        const shown = new Map(this.visible.map((id, i) => [id, (i + this.step) % 2 ? 1.07 : 0.93]));

        this.step++;
        this.rows.update((rows) => rows.map((row) => (shown.has(row.id) ? { ...row, price: Math.round(row.price * shown.get(row.id)! * 100) / 100 } : row)));
    }
}
