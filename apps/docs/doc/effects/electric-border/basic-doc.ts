import { Component } from '@angular/core';
import { ElectricBorder } from '@openng/optimus-ui/effects/electric-border';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'electric-border-basic-doc',
    standalone: true,
    imports: [ElectricBorder, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>The distortion is a declarative SVG filter animated with SMIL, so no JavaScript runs per frame. Animations pause off screen and for reduced motion.</p>
        </app-docsectiontext>
        <div class="card">
            <div class="flex justify-center py-6">
                <p-electric-border class="block" style="border-radius:1rem">
                    <div class="p-10 text-center" style="border-radius:1rem">Electric</div>
                </p-electric-border>
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ElectricBorderBasicDoc {
    code = {
        html: `<div class="flex justify-center py-6">
    <p-electric-border class="block" style="border-radius:1rem">
        <div class="p-10 text-center" style="border-radius:1rem">Electric</div>
    </p-electric-border>
</div>`
    };
}
