import { Component } from '@angular/core';
import { GridScan } from '@openng/optimus-ui/effects/gridscan';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gridscan-dotted-doc',
    standalone: true,
    imports: [GridScan, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Choose <i>lineStyle</i> as solid, dashed or dotted and set the scan <i>scanDirection</i>.</p>
        </app-docsectiontext>
        <div class="card p-0 overflow-hidden">
            <div class="grid gap-4 md:grid-cols-2">
                <p-gridscan lineStyle="dashed" scanDirection="forward" style="height: 14rem"></p-gridscan>
                <p-gridscan lineStyle="dotted" scanDirection="backward" scanColor="var(--p-green-300)" [lineThickness]="2" style="height: 14rem"></p-gridscan>
            </div>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class GridScanDottedDoc {
    code = {
        html: `<div class="grid gap-4 md:grid-cols-2">
    <p-gridscan lineStyle="dashed" scanDirection="forward" style="height: 14rem"></p-gridscan>
    <p-gridscan lineStyle="dotted" scanDirection="backward" scanColor="var(--p-green-300)" [lineThickness]="2" style="height: 14rem"></p-gridscan>
</div>`
    };
}
