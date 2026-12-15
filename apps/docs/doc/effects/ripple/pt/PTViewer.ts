import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RippleEffect } from '@openng/optimus-ui/effects/ripple';

@Component({
    selector: 'ripple-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, RippleEffect],
    template: `
        <app-docptviewer [docs]="docs">
            <p-ripple style="height: 12rem" class="rounded-border">
                <div class="flex items-center justify-center" style="height: 12rem">Ripple</div>
            </p-ripple>
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('RippleEffect'),
            key: 'RippleEffect'
        }
    ];
}
