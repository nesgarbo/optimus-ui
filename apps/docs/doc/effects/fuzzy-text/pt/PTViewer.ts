import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FuzzyText } from '@openng/optimus-ui/effects/fuzzy-text';

@Component({
    selector: 'fuzzy-text-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, FuzzyText],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex items-center justify-center" style="min-height: 10rem"><p-fuzzy-text text="Fuzzy" class="text-5xl font-black" /></div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('FuzzyText'),
            key: 'FuzzyText'
        }
    ];
}
