import { Component } from '@angular/core';
import { Dotpattern } from '@openng/optimus-ui/effects/dotpattern';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dotpattern-basic-doc',
    standalone: true,
    imports: [Dotpattern, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>A single CSS radial gradient tiled as a background, so there is no DOM node per dot.</p>
        </app-docsectiontext>
        <div class="card">
            <p-dotpattern class="block rounded-lg border border-surface" style="height:20rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Dots</div>
            </p-dotpattern>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class DotpatternBasicDoc {
    code = {
        html: `<p-dotpattern class="block rounded-lg border border-surface" style="height:20rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Dots</div>
</p-dotpattern>`
    };
}
