import { Component } from '@angular/core';
import { Scrollbar } from '@openng/optimus-ui/effects/scrollbar';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'scrollbar-basic-doc',
    standalone: true,
    imports: [Scrollbar, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The viewport keeps native scrolling; the thumb is an overlay you can drag, or click the track to jump. Give the component a height.</p>
        </app-docsectiontext>
        <div class="card">
            <p-scrollbar style="height: 16rem" ariaLabel="Demo content">
                @for (n of rows; track n) {
                    <p class="m-0 mb-3">Row {{ n }}. The native scroller still handles wheel, touch, keyboard and find in page.</p>
                }
            </p-scrollbar>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ScrollbarBasicDoc {
    rows = Array.from({ length: 30 }, (_, i) => i + 1);

    code = {
        html: `<p-scrollbar style="height: 16rem">
    <p>Long content</p>
</p-scrollbar>`
    };
}
