import { Component } from '@angular/core';
import { Gridpattern } from '@openng/optimus-ui/effects/gridpattern';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gridpattern-small-doc',
    standalone: true,
    imports: [Gridpattern, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Use a smaller cell and a tinted grid.</p>
        </app-docsectiontext>
        <div class="card">
            <p-gridpattern class="block rounded-lg border border-surface" style="height:20rem" [cellSize]="16" gridColor="rgba(99,102,241,0.3)" fadeColor="var(--p-content-background)">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Small grid</div>
            </p-gridpattern>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GridpatternSmallDoc {
    code = {
        html: `<p-gridpattern class="block rounded-lg border border-surface" style="height:20rem" [cellSize]="16" gridColor="rgba(99,102,241,0.3)" fadeColor="var(--p-content-background)">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Small grid</div>
</p-gridpattern>`
    };
}
