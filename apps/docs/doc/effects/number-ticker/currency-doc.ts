import { Component } from '@angular/core';
import { NumberTicker } from '@openng/optimus-ui/effects/number-ticker';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'number-ticker-currency-doc',
    standalone: true,
    imports: [NumberTicker, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pass any <i>Intl.NumberFormat</i> options.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-number-ticker [value]="4299.5" locale="en-US" [formatOptions]="{ style: 'currency', currency: 'USD' }" [duration]="2500" class="text-5xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class NumberTickerCurrencyDoc {
    code = {
        html: `<p-number-ticker [value]="4299.5" locale="en-US" [formatOptions]="{ style: 'currency', currency: 'USD' }" [duration]="2500" class="text-5xl font-bold" />`
    };
}
