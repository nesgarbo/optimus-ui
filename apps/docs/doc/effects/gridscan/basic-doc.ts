import { Component } from '@angular/core';
import { GridScan } from '@openng/optimus-ui/effects/gridscan';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gridscan-basic-doc',
    standalone: true,
    imports: [GridScan, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>A grid tunnel with a scan line that sweeps back and forth. Content stays on top.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <p-gridscan style="height: 22rem">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Grid Scan</div>
            </p-gridscan>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GridScanBasicDoc {
    code = {
        html: `<p-gridscan style="height: 22rem">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height: 22rem">Grid Scan</div>
</p-gridscan>`
    };
}
