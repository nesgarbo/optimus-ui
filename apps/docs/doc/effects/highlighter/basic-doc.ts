import { Component } from '@angular/core';
import { Highlighter } from '@openng/optimus-ui/effects/highlighter';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'highlighter-basic-doc',
    standalone: true,
    imports: [Highlighter, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Highlight, underline and strike-through are CSS gradients and follow line wraps. Box, circle, crossed-off and bracket draw an SVG over the element and reveal it with clip-path. They play when scrolled into view.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p class="text-2xl m-0">Make the <p-highlighter action="highlight">important part</p-highlighter> stand out.</p>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class HighlighterBasicDoc {
    code = {
        html: `<p class="text-2xl m-0">Make the <p-highlighter action="highlight">important part</p-highlighter> stand out.</p>`
    };
}
