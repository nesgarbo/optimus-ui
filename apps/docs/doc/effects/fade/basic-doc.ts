import { Component } from '@angular/core';
import { Fade } from '@openng/optimus-ui/effects/fade';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'fade-basic-doc',
    standalone: true,
    imports: [Fade, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>A CSS transition driven by one IntersectionObserver. Content is shown immediately when the user prefers reduced motion.</p>
        </app-docsectiontext>
        <div class="card">
            <div class="flex gap-4 justify-center">
                <p-fade><div class="p-4 rounded-lg border border-surface">Plain fade</div></p-fade>
                <p-fade direction="up"><div class="p-4 rounded-lg border border-surface">From below</div></p-fade>
                <p-fade direction="left"><div class="p-4 rounded-lg border border-surface">From the left</div></p-fade>
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FadeBasicDoc {
    code = {
        html: `<div class="flex gap-4 justify-center">
    <p-fade><div class="p-4 rounded-lg border border-surface">Plain fade</div></p-fade>
    <p-fade direction="up"><div class="p-4 rounded-lg border border-surface">From below</div></p-fade>
    <p-fade direction="left"><div class="p-4 rounded-lg border border-surface">From the left</div></p-fade>
</div>`
    };
}
