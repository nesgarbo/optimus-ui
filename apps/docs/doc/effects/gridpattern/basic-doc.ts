import { Component } from '@angular/core';
import { Gridpattern } from '@openng/optimus-ui/effects/gridpattern';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gridpattern-basic-doc',
    standalone: true,
    imports: [Gridpattern, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Two CSS linear gradients draw the lines. Set <i>fadeColor</i> to the surface color so the grid fades into it at the edges.</p>
        </app-docsectiontext>
        <div class="card">
            <p-gridpattern class="block rounded-lg border border-surface" style="height:20rem" fadeColor="var(--p-content-background)">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Grid</div>
            </p-gridpattern>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GridpatternBasicDoc {
    code = {
        html: `<p-gridpattern class="block rounded-lg border border-surface" style="height:20rem" fadeColor="var(--p-content-background)">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Grid</div>
</p-gridpattern>`
    };
}
