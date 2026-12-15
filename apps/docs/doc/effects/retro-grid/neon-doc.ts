import { Component } from '@angular/core';
import { RetroGrid } from '@openng/optimus-ui/effects/retro-grid';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'retro-grid-neon-doc',
    standalone: true,
    imports: [RetroGrid, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>A dark surface with a neon grid at a steeper angle.</p>
        </app-docsectiontext>
        <div class="card">
            <p-retro-grid class="block rounded-lg" style="height:22rem" fadeColor="var(--p-content-background)" gridColor="rgba(236,72,153,0.9)" angle="55deg" cellSize="50px" duration="8s">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Synthwave</div>
            </p-retro-grid>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class RetroGridNeonDoc {
    code = {
        html: `<p-retro-grid class="block rounded-lg" style="height:22rem" fadeColor="var(--p-content-background)" gridColor="rgba(236,72,153,0.9)" angle="55deg" cellSize="50px" duration="8s">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Synthwave</div>
</p-retro-grid>`
    };
}
