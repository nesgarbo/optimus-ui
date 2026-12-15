import { Component } from '@angular/core';
import { NumberTicker } from '@openng/optimus-ui/effects/number-ticker';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'number-ticker-basic-doc',
    standalone: true,
    imports: [NumberTicker, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                An eased requestAnimationFrame loop outside the Angular zone, started when the number scrolls into view and rerun when <i>value</i> changes. Formatting uses <i>Intl.NumberFormat</i>; the final value is always readable by screen
                readers.
            </p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-number-ticker [value]="12500" class="text-6xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class NumberTickerBasicDoc {
    code = {
        html: `<p-number-ticker [value]="12500" class="text-6xl font-bold" />`
    };
}
