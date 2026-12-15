import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { rowsToWorkbook, Spreadsheet } from '@openng/optimus-ui/spreadsheet';
import type { SpreadsheetData } from '@openng/optimus-ui/types/spreadsheet';

@Component({
    selector: 'spreadsheet-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Spreadsheet],
    template: `
        <app-docptviewer [docs]="docs">
            <p-spreadsheet [(value)]="book" style="height: 18rem" />
        </app-docptviewer>
    `
})
export class PTViewer {
    book = signal<SpreadsheetData | null>(
        rowsToWorkbook(
            [
                ['Item', 'Price', 'Qty', 'Total'],
                ['Notebook', 4.5, 10, '=B2*C2'],
                ['Pen', 1.2, 25, '=B3*C3']
            ],
            { header: true, name: 'Order' }
        )
    );

    docs = [
        {
            data: getPTOptions('Spreadsheet'),
            key: 'Spreadsheet'
        }
    ];
}
