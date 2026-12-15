import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { PTComponent } from '@/doc/effects/number-ticker/pt/PTComponent';
import { NumberTickerImportDoc } from '@/doc/effects/number-ticker/import-doc';
import { NumberTickerBasicDoc } from '@/doc/effects/number-ticker/basic-doc';
import { NumberTickerCurrencyDoc } from '@/doc/effects/number-ticker/currency-doc';

@Component({
    template: `<app-doc docTitle="Angular Number Ticker Effect - Optimus UI" header="Number Ticker" description="Animated counting number." [docs]="docs" [apiDocs]="['NumberTicker']" [ptDocs]="ptComponent" themeDocs="numberticker"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class NumberTickerDemo {
    docs = [
        { id: 'import', label: 'Import', component: NumberTickerImportDoc },
        { id: 'basic', label: 'Basic', component: NumberTickerBasicDoc },
        { id: 'currency', label: 'Currency', component: NumberTickerCurrencyDoc }
    ];

    ptComponent = PTComponent;
}
