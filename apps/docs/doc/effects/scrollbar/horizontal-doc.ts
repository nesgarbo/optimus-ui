import { Component } from '@angular/core';
import { Scrollbar } from '@openng/optimus-ui/effects/scrollbar';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'scrollbar-horizontal-doc',
    standalone: true,
    imports: [Scrollbar, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set <i>orientation</i> to <i>horizontal</i> for sideways content.</p>
        </app-docsectiontext>
        <div class="card">
            <p-scrollbar orientation="horizontal">
                <div class="flex gap-3 pb-4" style="width: 120rem">
                    @for (n of [1, 2, 3, 4, 5, 6, 7, 8]; track n) {
                        <div class="flex h-24 w-48 shrink-0 items-center justify-center rounded border border-surface">Card {{ n }}</div>
                    }
                </div>
            </p-scrollbar>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ScrollbarHorizontalDoc {
    code = {
        html: `<p-scrollbar orientation="horizontal">...</p-scrollbar>`
    };
}
