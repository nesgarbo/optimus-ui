import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { TracingBeam } from '@openng/optimus-ui/effects/tracing-beam';

@Component({
    selector: 'tracing-beam-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, TracingBeam],
    template: `
        <app-docptviewer [docs]="docs">
            <p-tracing-beam
                ><div class="py-4">
                    <h3 class="mt-0">Title</h3>
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                </div></p-tracing-beam
            >
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('TracingBeam'),
            key: 'TracingBeam'
        }
    ];
}
