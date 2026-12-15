import { Component } from '@angular/core';
import { ElectricBorder } from '@openng/optimus-ui/effects/electric-border';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'electric-border-tuning-doc',
    standalone: true,
    imports: [ElectricBorder, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Tune the animation speed, the distortion strength and the border width.</p>
        </app-docsectiontext>
        <div class="card">
            <div class="flex justify-center py-6">
                <p-electric-border class="block" style="border-radius:9999px" color="var(--p-cyan-400)" [speed]="2" [chaos]="1.6" [thickness]="3">
                    <div class="px-10 py-6 text-center" style="border-radius:9999px">Chaotic</div>
                </p-electric-border>
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ElectricBorderTuningDoc {
    code = {
        html: `<div class="flex justify-center py-6">
    <p-electric-border class="block" style="border-radius:9999px" color="var(--p-cyan-400)" [speed]="2" [chaos]="1.6" [thickness]="3">
        <div class="px-10 py-6 text-center" style="border-radius:9999px">Chaotic</div>
    </p-electric-border>
</div>`
    };
}
