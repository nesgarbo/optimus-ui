import { Component } from '@angular/core';
import { RetroGrid } from '@openng/optimus-ui/effects/retro-grid';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'retro-grid-basic-doc',
    standalone: true,
    imports: [RetroGrid, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pure CSS: only a transform is animated, so it stays on the compositor. Set <i>fadeColor</i> to the surface color.</p>
        </app-docsectiontext>
        <div class="card">
            <p-retro-grid class="block rounded-lg border border-surface" style="height:22rem" fadeColor="var(--p-content-background)">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Retro grid</div>
            </p-retro-grid>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class RetroGridBasicDoc {
    code = {
        html: `<p-retro-grid class="block rounded-lg border border-surface" style="height:22rem" fadeColor="var(--p-content-background)">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Retro grid</div>
</p-retro-grid>`
    };
}
