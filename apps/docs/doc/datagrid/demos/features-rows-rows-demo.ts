import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridRowEvent } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-rows-demo',
    imports: [DataGridParts, FormsModule, Checkbox, Select],
    standalone: true,
    template: `
        <h3 id="rows-title" class="mb-2 text-lg font-semibold">Products</h3>
        <p-data-grid-root
            [data]="rows"
            dataKey="id"
            ariaLabelledby="rows-title"
            selectionMode="single"
            [rowHeight]="rowHeight()"
            [rowHover]="hover()"
            [highlightOnSelect]="highlight()"
            [rowClassName]="rowClass"
            (rowClick)="log('click', $event)"
            (rowDoubleClick)="log('double click', $event)"
            (rowContextMenu)="menu($event)"
        >
            <p-data-grid-toolbar ariaLabelledby="rows-title" class="flex flex-wrap items-center gap-4">
                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="hover()" (ngModelChange)="hover.set($event)" /> Highlight the row under the pointer</label>
                <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="highlight()" (ngModelChange)="highlight.set($event)" /> Highlight the selected row</label>
                <label class="flex items-center gap-2">
                    Row height
                    <p-select appendTo="body" ariaLabel="Row height" [options]="rowHeightOptions" optionLabel="label" optionValue="value" [ngModel]="rowHeight()" (ngModelChange)="rowHeight.set($event)" />
                </label>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="150"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Quantity</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <p class="status mt-3 text-sm text-muted-color" role="status">{{ last() }}</p>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesRowsRowsDemo {
    readonly rows: Product[] = createProducts(2000);
    readonly hover = signal(true);
    readonly highlight = signal(true);
    readonly rowHeight = signal(40);
    readonly rowHeightOptions = [32, 40, 56].map((value) => ({ label: `${value} px`, value }));
    readonly last = signal('Click, double click or right click a row.');
    readonly rowClass = (data: unknown) => ((data as Product).quantity < 25 ? 'font-semibold' : undefined);

    log(kind: string, event: DataGridRowEvent): void {
        this.last.set(`${kind} on ${(event.data as Product).name}, row ${event.index + 1}`);
    }

    menu(event: DataGridRowEvent): void {
        event.originalEvent.preventDefault();
        this.log('context menu', event);
    }
}
