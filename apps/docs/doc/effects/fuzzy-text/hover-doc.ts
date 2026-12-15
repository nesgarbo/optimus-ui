import { Component } from '@angular/core';
import { FuzzyText } from '@openng/optimus-ui/effects/fuzzy-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'fuzzy-text-hover-doc',
    standalone: true,
    imports: [FuzzyText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-fuzzy-text text="Hover me" [baseIntensity]="0.05" [hoverIntensity]="0.6" [fuzzRange]="40" class="text-7xl font-black" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FuzzyTextHoverDoc {
    code = {
        html: `<p-fuzzy-text text="Hover me" [baseIntensity]="0.05" [hoverIntensity]="0.6" [fuzzRange]="40" class="text-7xl font-black" />`
    };
}
