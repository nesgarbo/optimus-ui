import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-end-reached-demo',
    imports: [DataGridParts, DecimalPipe],
    standalone: true,
    template: `
        <p class="m-0 mb-3" role="status">
            @if (drawn()) {
                {{ rows().length | number }} of {{ all.length | number }} products loaded.
            } @else {
                Drawing the grid.
            }
        </p>
        <p-data-grid-root [data]="rows()" dataKey="id" ariaLabel="Products that load as the end is reached" [rowHover]="true" (ready)="drawn.set(true)" (endReached)="more()">
            <p-data-grid-table-container [style.height.px]="400">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [width]="140">
                                <p-data-grid-thead-title>Category</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120">
                                <p-data-grid-thead-title>Price</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesLargeDataEndReachedDemo {
    readonly all = createProducts(2000);
    readonly rows = signal(this.all.slice(0, 200));
    readonly drawn = signal(false);

    more() {
        this.rows.update((rows) => (rows.length < this.all.length ? this.all.slice(0, rows.length + 200) : rows));
    }
}
