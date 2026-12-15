import { Component } from '@angular/core';
import { AnimatedTimeline, AnimatedTimelineEntry } from '@openng/optimus-ui/effects/animated-timeline';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'animated-timeline-basic-doc',
    standalone: true,
    imports: [AnimatedTimeline, AnimatedTimelineEntry, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Mark the title of each <i>p-animated-timeline-entry</i> with the <i>entryTitle</i> attribute. The line fills and the dots light up with a scroll-driven animation; titles stay sticky.</p>
        </app-docsectiontext>
        <div class="card">
            <p-animated-timeline>
                @for (e of entries; track e.year) {
                    <p-animated-timeline-entry>
                        <span entryTitle>{{ e.year }}</span>
                        <p class="m-0">{{ e.text }}</p>
                    </p-animated-timeline-entry>
                }
            </p-animated-timeline>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class AnimatedTimelineBasicDoc {
    entries = [
        { year: '2022', text: 'First prototype of the component library.' },
        { year: '2023', text: 'Signals everywhere, standalone only.' },
        { year: '2024', text: 'Zoneless change detection by default.' },
        { year: '2025', text: 'Scroll-driven animations replace scroll listeners.' }
    ];

    code = {
        html: `<p-animated-timeline>
    @for (e of entries; track e.year) {
        <p-animated-timeline-entry>
            <span entryTitle>{{ e.year }}</span>
            <p class="m-0">{{ e.text }}</p>
        </p-animated-timeline-entry>
    }
</p-animated-timeline>`
    };
}
