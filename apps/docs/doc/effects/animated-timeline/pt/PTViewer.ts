import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { AnimatedTimeline, AnimatedTimelineEntry } from '@openng/optimus-ui/effects/animated-timeline';

@Component({
    selector: 'animated-timeline-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, AnimatedTimeline, AnimatedTimelineEntry],
    template: `
        <app-docptviewer [docs]="docs">
            <p-animated-timeline gap="2rem"
                ><p-animated-timeline-entry
                    ><span entryTitle>First</span>
                    <p class="m-0">Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p></p-animated-timeline-entry
                ><p-animated-timeline-entry
                    ><span entryTitle>Second</span>
                    <p class="m-0">Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p></p-animated-timeline-entry
                ></p-animated-timeline
            >
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('AnimatedTimeline'),
            key: 'AnimatedTimeline'
        },
        {
            data: getPTOptions('AnimatedTimelineEntry'),
            key: 'AnimatedTimelineEntry'
        }
    ];
}
