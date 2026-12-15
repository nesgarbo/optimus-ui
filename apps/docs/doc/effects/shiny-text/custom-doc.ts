import { Component } from '@angular/core';
import { ShinyText } from '@openng/optimus-ui/effects/shiny-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'shiny-text-custom-doc',
    standalone: true,
    imports: [ShinyText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-shiny-text text="Warm shimmer" textColor="var(--p-yellow-700)" shimmerColor="var(--p-yellow-200)" [shimmerWidth]="30" [duration]="2" class="text-4xl font-semibold" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ShinyTextCustomDoc {
    code = {
        html: `<p-shiny-text text="Warm shimmer" textColor="var(--p-yellow-700)" shimmerColor="var(--p-yellow-200)" [shimmerWidth]="30" [duration]="2" class="text-4xl font-semibold" />`
    };
}
