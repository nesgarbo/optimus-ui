import { Component } from '@angular/core';
import { ShineBorder } from '@openng/optimus-ui/effects/shine-border';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'shine-border-colors-doc',
    standalone: true,
    imports: [ShineBorder, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Choose the three gradient colors, width and speed.</p>
        </app-docsectiontext>
        <div class="card">
            <p-shine-border class="block mx-auto max-w-md" colorFrom="var(--p-cyan-400)" colorMiddle="var(--p-blue-500)" colorTo="var(--p-purple-500)" borderRadius="1rem" borderWidth="2px" duration="3s">
                <div class="p-8 text-center">Thicker and faster</div>
            </p-shine-border>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ShineBorderColorsDoc {
    code = {
        html: `<p-shine-border class="block mx-auto max-w-md" colorFrom="var(--p-cyan-400)" colorMiddle="var(--p-blue-500)" colorTo="var(--p-purple-500)" borderRadius="1rem" borderWidth="2px" duration="3s">
    <div class="p-8 text-center">Thicker and faster</div>
</p-shine-border>`
    };
}
