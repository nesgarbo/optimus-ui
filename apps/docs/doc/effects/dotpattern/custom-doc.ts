import { Component } from '@angular/core';
import { Dotpattern } from '@openng/optimus-ui/effects/dotpattern';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dotpattern-custom-doc',
    standalone: true,
    imports: [Dotpattern, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Change the spacing, the dot size and how far the dots reach.</p>
        </app-docsectiontext>
        <div class="card">
            <p-dotpattern class="block rounded-lg border border-surface" style="height:20rem" color="rgba(59,130,246,0.8)" [gap]="24" [radius]="2" fadeRadius="300px">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Blue dots</div>
            </p-dotpattern>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class DotpatternCustomDoc {
    code = {
        html: `<p-dotpattern class="block rounded-lg border border-surface" style="height:20rem" color="rgba(59,130,246,0.8)" [gap]="24" [radius]="2" fadeRadius="300px">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Blue dots</div>
</p-dotpattern>`
    };
}
