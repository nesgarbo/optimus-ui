import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { DataGridParts, type DataGridRootPassThrough, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-pass-through-test-ids-demo',
    imports: [DataGridParts, DataGridSortIconsUI, ButtonDirective],
    standalone: true,
    template: `
        <div class="mb-3">
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="read()">List the test ids</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Orders with test ids" [pt]="pt">
            <p-data-grid-table-container [style.height.px]="260">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            @for (column of columns; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" [dataType]="column.dataType" [width]="column.width">
                                    <p-data-grid-sort [pt]="{ button: { 'data-testid': 'sort-' + column.field } }">
                                        <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                    </p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            }
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="mt-3 font-mono text-sm text-muted-color break-all" role="status">{{ found().length ? found().join(', ') : 'Press the button to read the test ids from the page.' }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesPassThroughPassThroughTestIdsDemo {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    readonly rows: Product[] = createProducts(500);
    readonly found = signal<string[]>([]);
    readonly columns = [
        { field: 'code', title: 'Code', width: 140, dataType: 'string' as const },
        { field: 'name', title: 'Name', width: 260, dataType: 'string' as const },
        { field: 'price', title: 'Price', width: 140, dataType: 'number' as const }
    ];
    readonly pt: DataGridRootPassThrough = {
        root: { 'data-testid': 'orders-grid' },
        tableContainer: { 'data-testid': 'orders-scroller' },
        theadCell: ({ instance }) => ({ 'data-testid': `header-${(instance as { field(): string }).field()}` })
    };

    read(): void {
        const ids = [...this.host.nativeElement.querySelectorAll('[data-testid]')].map((element) => element.getAttribute('data-testid')!);

        this.found.set(ids);
    }
}
