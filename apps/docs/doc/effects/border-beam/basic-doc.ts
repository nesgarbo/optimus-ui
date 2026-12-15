import { Component } from '@angular/core';
import { BorderBeam } from '@openng/optimus-ui/effects/border-beam';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'border-beam-basic-doc',
    standalone: true,
    imports: [BorderBeam, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pure CSS: the beam rides <i>offset-path</i>. Colors, radius, duration and size come from the <i>borderBeam</i> design tokens. It pauses off screen and is disabled when the user prefers reduced motion.</p>
        </app-docsectiontext>
        <div class="card">
            <p-border-beam class="block mx-auto max-w-md">
                <div class="p-8 text-center">Content wrapped by the beam</div>
            </p-border-beam>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class BorderBeamBasicDoc {
    code = {
        html: `<p-border-beam class="block mx-auto max-w-md">
    <div class="p-8 text-center">Content wrapped by the beam</div>
</p-border-beam>`
    };
}
