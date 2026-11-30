import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    template: `
        <app-docsectiontext>
            <p>
                The component is standalone and needs no other library: the grid and the formulas are drawn by the component itself, and the toolbar is made of the components of this library (button, select, color picker, tabs and tooltip) with
                PrimeIcons, so it takes its look from the theme and from the <i>spreadsheet</i> design tokens. Formulas start with <i>=</i> and can use cells, ranges, other sheets and functions such as <i>SUM</i>, <i>AVERAGE</i>, <i>IF</i>,
                <i>ROUND</i>, <i>COUNTIF</i> and <i>CONCAT</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
    `
})
export class ImportDoc {
    code = {
        typescript: `import { Spreadsheet, rowsToWorkbook } from '@openng/optimus-ui/spreadsheet';`
    };
}
