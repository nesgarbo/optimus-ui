import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-parcel-sorter-clock-pause-and-reduced-motion-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The clock takes an injected scheduler and uses one animation-frame callback. A transfer lasts 850 ms. Pause cancels the callback and keeps the interpolated position, and the next run completes the remaining distance.
                <b>Step transfer</b> pauses first and then completes exactly one transfer. Nothing loops or replays on its own.
            </p>
            <p>
                With reduced motion the parcels jump between the endpoints of a transfer, with the same order, reservations and counts. A change of the media preference pauses the batch. The clock also pauses when the page becomes hidden. When the
                component is destroyed it removes its listeners, cancels the callback and disposes the store.
            </p>
        </app-docsectiontext>
    `
})
export class ParcelSorterClockPauseAndReducedMotionDoc {}
