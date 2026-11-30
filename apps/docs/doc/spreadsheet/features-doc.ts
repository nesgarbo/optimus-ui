import { Component, signal, viewChild } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { rowsToWorkbook, Spreadsheet } from '@openng/optimus-ui/spreadsheet';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'features-doc',
    standalone: true,
    imports: [Spreadsheet, ButtonModule, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Drag the edge of a header to resize a column or a row. <i>toggleMerge</i> merges the selected cells, or splits them. <i>toggleFilter</i> puts a drop-down on the first row of the data, where the values of a column can be hidden or the
                rows sorted, and <i>sortBy</i> sorts by a column from code. <i>addChart</i> draws a <i>bar</i>, <i>line</i> or <i>pie</i> chart over the sheet from a range, with the categories in the first column and the names of the series in the
                first row; it follows the cells when they change, and <i>removeChart</i> takes it off. All of it is part of the workbook, so <i>[(value)]</i> keeps it, and each change can be undone. The charts are loaded only when a sheet has one.
            </p>
        </app-docsectiontext>
        <div class="card flex flex-col gap-4">
            <div class="flex flex-wrap gap-2">
                <p-button label="Merge" size="small" severity="secondary" (onClick)="sheet().toggleMerge()" />
                <p-button label="Filter" size="small" severity="secondary" (onClick)="sheet().toggleFilter()" />
                <p-button label="Sort by sales" size="small" severity="secondary" (onClick)="sheet().sortBy(2, true)" />
                <p-button label="Bar chart" size="small" severity="secondary" (onClick)="sheet().addChart('bar', 'A1:C6')" />
            </div>
            <p-spreadsheet [value]="book()" style="height: 30rem" />
        </div>
        <app-code></app-code>
    `
})
export class FeaturesDoc {
    readonly sheet = viewChild.required(Spreadsheet);

    readonly book = signal(
        rowsToWorkbook(
            [
                ['Region', 'Q1', 'Sales'],
                ['North', 120, 340],
                ['South', 90, 280],
                ['East', 150, 410],
                ['West', 70, 190],
                ['Total', '=SUM(B2:B5)', '=SUM(C2:C5)']
            ],
            { header: true }
        )
    );
}
