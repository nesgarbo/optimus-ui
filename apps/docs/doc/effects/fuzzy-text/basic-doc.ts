import { Component } from '@angular/core';
import { FuzzyText } from '@openng/optimus-ui/effects/fuzzy-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'fuzzy-text-basic-doc',
    standalone: true,
    imports: [FuzzyText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The text is drawn once to an offscreen canvas and re-blitted row by row with a random horizontal offset at 30 fps. Font and color are read from the surrounding CSS. Reduced motion draws still text.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-fuzzy-text text="FUZZY" class="text-8xl font-black text-primary" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FuzzyTextBasicDoc {
    code = {
        html: `<p-fuzzy-text text="FUZZY" class="text-8xl font-black text-primary" />`
    };
}
