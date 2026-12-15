import { Component } from '@angular/core';
import { BorderBeam } from '@openng/optimus-ui/effects/border-beam';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'border-beam-colors-doc',
    standalone: true,
    imports: [BorderBeam, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set the gradient, radius, lap duration and beam size.</p>
        </app-docsectiontext>
        <div class="card">
            <p-border-beam class="block mx-auto max-w-md" colorFrom="var(--p-cyan-400)" colorTo="var(--p-purple-500)" borderRadius="1.5rem" borderColor="var(--p-content-border-color)" duration="6s" beamSize="180px">
                <div class="p-8 text-center">Faster cyan to violet beam</div>
            </p-border-beam>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class BorderBeamColorsDoc {
    code = {
        html: `<p-border-beam class="block mx-auto max-w-md" colorFrom="var(--p-cyan-400)" colorTo="var(--p-purple-500)" borderRadius="1.5rem" borderColor="var(--p-content-border-color)" duration="6s" beamSize="180px">
    <div class="p-8 text-center">Faster cyan to violet beam</div>
</p-border-beam>`
    };
}
