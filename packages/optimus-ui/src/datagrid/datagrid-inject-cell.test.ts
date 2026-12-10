import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { injectDataGrid, injectDataGridCell } from './datagrid-export-parts';
import { DataGridModule } from './datagrid.module';

// What this protects: `injectDataGridCell()` gives a component inside `p-data-grid-cell` the field, key, position, row, value and text of the
// cell as signals that follow the row; outside the grid `injectDataGrid()` and `injectDataGridCell()` throw an error that says where they belong.

interface Row {
    id: number;
    stock: number;
}

@Component({
    selector: 'test-stock-level',
    standalone: true,
    template: `{{ cell.formatted() }}|{{ cell.key() }}|{{ cell.field() }}|{{ cell.item().stock }}`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class StockLevel {
    readonly cell = injectDataGridCell<Row>();
}

@Component({
    standalone: true,
    imports: [DataGridModule, StockLevel],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Stock">
            <p-data-grid-table-container [style.height.px]="200" [style.width.px]="300">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="stock" dataType="number" [width]="120"><p-data-grid-thead-title>Stock</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="stock"><test-stock-level /></p-data-grid-cell>
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    readonly rows: Row[] = [
        { id: 7, stock: 3 },
        { id: 8, stock: 40 }
    ];
}

@Component({ standalone: true, template: '' })
class Outside {
    readonly grid = (() => {
        try {
            return injectDataGrid();
        } catch (error) {
            return error as Error;
        }
    })();
    readonly cell = (() => {
        try {
            return injectDataGridCell();
        } catch (error) {
            return error as Error;
        }
    })();
}

describe('injectDataGridCell', () => {
    afterEach(() => TestBed.resetTestingModule());

    it('gives the cell as signals that follow its row', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(Host);
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 50));
        await fixture.whenStable();
        const texts = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('test-stock-level')).map((node) => node.textContent);
        expect(texts).toEqual(['3|7|stock|3', '40|8|stock|40']);
    });

    it('says where it belongs when used outside the grid', () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const outside = TestBed.createComponent(Outside).componentInstance;
        expect((outside.grid as Error).message).toContain('p-data-grid-root');
        expect((outside.cell as Error).message).toContain('p-data-grid-cell');
    });
});
