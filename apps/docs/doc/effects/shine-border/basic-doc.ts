import { Component } from '@angular/core';
import { ShineBorder } from '@openng/optimus-ui/effects/shine-border';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'shine-border-basic-doc',
    standalone: true,
    imports: [ShineBorder, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pure CSS: a registered <i>@property</i> angle rotates a masked <i>conic-gradient</i>. Colors, radius, width and duration come from the <i>shineBorder</i> design tokens. It pauses off screen and stays still for reduced motion.</p>
        </app-docsectiontext>
        <div class="card">
            <p-shine-border class="block mx-auto max-w-md">
                <div class="p-8 text-center">Shining border</div>
            </p-shine-border>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ShineBorderBasicDoc {
    code = {
        html: `<p-shine-border class="block mx-auto max-w-md">
    <div class="p-8 text-center">Shining border</div>
</p-shine-border>`
    };
}
