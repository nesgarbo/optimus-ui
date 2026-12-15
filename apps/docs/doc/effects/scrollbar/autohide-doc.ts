import { Component } from '@angular/core';
import { Scrollbar } from '@openng/optimus-ui/effects/scrollbar';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'scrollbar-autohide-doc',
    standalone: true,
    imports: [Scrollbar, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>With <i>autoHide</i> the thumb fades in only while hovering or scrolling.</p>
        </app-docsectiontext>
        <div class="card">
            <p-scrollbar [autoHide]="true" style="height: 16rem">
                @for (n of rows; track n) {
                    <p class="m-0 mb-3">Row {{ n }}. The native scroller still handles wheel, touch, keyboard and find in page.</p>
                }
            </p-scrollbar>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ScrollbarAutohideDoc {
    rows = Array.from({ length: 30 }, (_, i) => i + 1);

    code = {
        html: `<p-scrollbar [autoHide]="true" style="height: 16rem">...</p-scrollbar>`
    };
}
