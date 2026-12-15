import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Marquee, MarqueeItem } from '@openng/optimus-ui/effects/marquee';

@Component({
    selector: 'marquee-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Marquee, MarqueeItem],
    template: `
        <app-docptviewer [docs]="docs">
            <p-marquee ariaLabel="Highlights" [fade]="true"
                ><ng-template pMarqueeItem><span class="px-4 py-2 rounded-border border border-surface">One</span></ng-template
                ><ng-template pMarqueeItem><span class="px-4 py-2 rounded-border border border-surface">Two</span></ng-template
                ><ng-template pMarqueeItem><span class="px-4 py-2 rounded-border border border-surface">Three</span></ng-template></p-marquee
            >
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('Marquee'),
            key: 'Marquee'
        }
    ];
}
