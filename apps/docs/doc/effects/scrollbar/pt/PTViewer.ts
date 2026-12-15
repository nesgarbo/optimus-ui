import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Scrollbar } from '@openng/optimus-ui/effects/scrollbar';

@Component({
    selector: 'scrollbar-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Scrollbar],
    template: `
        <app-docptviewer [docs]="docs">
            <p-scrollbar ariaLabel="Content" style="height: 12rem" class="rounded-border border border-surface"
                ><div class="p-4">
                    <p class="m-0">Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
                </div></p-scrollbar
            >
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Scrollbar'),
            key: 'Scrollbar'
        }
    ];
}
