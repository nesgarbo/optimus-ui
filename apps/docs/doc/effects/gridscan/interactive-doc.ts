import { Component } from '@angular/core';
import { GridScan } from '@openng/optimus-ui/effects/gridscan';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gridscan-interactive-doc',
    standalone: true,
    imports: [GridScan, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p><i>enablePointer</i> tilts the grid with the pointer, <i>scanOnClick</i> fires an extra scan on click, and <i>enableGyro</i> uses the device orientation on phones.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-gridscan [enablePointer]="true" [scanOnClick]="true" scanColor="var(--p-sky-400)" linesColor="var(--p-sky-900)" [scanOpacity]="0.7" [bloomIntensity]="0.4" style="height: 22rem">
                <div class="flex items-center justify-center text-2xl font-semibold" style="height: 22rem">Move the pointer, click to scan</div>
            </p-gridscan>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GridScanInteractiveDoc {
    code = {
        html: `<p-gridscan [enablePointer]="true" [scanOnClick]="true" scanColor="var(--p-sky-400)" linesColor="var(--p-sky-900)" [scanOpacity]="0.7" [bloomIntensity]="0.4" style="height: 22rem">
    <div class="flex items-center justify-center text-2xl font-semibold" style="height: 22rem">Move the pointer, click to scan</div>
</p-gridscan>`
    };
}
