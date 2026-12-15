import { Component } from '@angular/core';
import { FlickeringGrid } from '@openng/optimus-ui/effects/flickering-grid';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'flickering-grid-custom-doc',
    standalone: true,
    imports: [FlickeringGrid, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Larger squares, a higher flicker chance and more opacity.</p>
        </app-docsectiontext>
        <div class="card">
            <p-flickering-grid class="block rounded-lg" style="height:20rem" color="#38bdf8" [squareSize]="6" [gridGap]="4" [flickerChance]="0.8" [maxOpacity]="0.6">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Blue flicker</div>
            </p-flickering-grid>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FlickeringGridCustomDoc {
    code = {
        html: `<p-flickering-grid class="block rounded-lg" style="height:20rem" color="#38bdf8" [squareSize]="6" [gridGap]="4" [flickerChance]="0.8" [maxOpacity]="0.6">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Blue flicker</div>
</p-flickering-grid>`
    };
}
