import { AppDocPtViewer } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { CircularGauge, LinearGauge } from '@openng/optimus-ui/gauges';
import { getGaugePTOptions } from './ptoptions';

@Component({
    selector: 'gauges-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, CircularGauge, LinearGauge],
    template: `
        <app-docptviewer [docs]="docs">
            <div class="flex flex-wrap items-center justify-center gap-8">
                <p-circulargauge style="width: 220px" title="Speed" [value]="132" [minimum]="0" [maximum]="200" format="{value}" annotation="km/h" />
                <p-lineargauge style="width: 320px" title="Battery" [value]="64" format="{value}%" />
            </div>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getGaugePTOptions(),
            key: 'CircularGauge'
        },
        {
            data: getGaugePTOptions(),
            key: 'LinearGauge'
        }
    ];
}
