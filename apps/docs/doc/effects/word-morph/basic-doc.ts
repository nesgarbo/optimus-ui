import { Component } from '@angular/core';
import { WordMorph } from '@openng/optimus-ui/effects/word-morph';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'word-morph-basic-doc',
    standalone: true,
    imports: [WordMorph, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Two layers are blurred and cross faded with the Web Animations API while an SVG threshold filter turns the blur into a liquid edge. It pauses off screen.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-word-morph [words]="['Design', 'Develop', 'Deploy', 'Delight']" class="text-6xl font-bold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class WordMorphBasicDoc {
    code = {
        html: `<p-word-morph [words]="['Design', 'Develop', 'Deploy', 'Delight']" class="text-6xl font-bold" />`
    };
}
