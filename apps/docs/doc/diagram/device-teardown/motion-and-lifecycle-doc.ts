import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-device-teardown-motion-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A full assembled-to-exploded transition lasts 650 ms. One scheduled callback interpolates the position and size of each part with a bounded ease and then commits the exact endpoint amounts. Reversing samples the current placement and
                scales the duration to the remaining distance, Pause cancels the callback and keeps the placement, and Resume finishes the remaining distance. Callouts appear when a part reaches at least 99% of its separated placement, where the
                labels read without overlap. Assembly steps are explicit static placements: there is no automatic stepping, autoplay, loop or physics.
            </p>
            <p>
                Reduced motion applies the exact assembled and exploded endpoints at once and schedules no frames; the ten-step installation order stays available. A change of the media preference pauses the current transition first, a hidden
                document pauses it and needs an explicit Resume, and Reset fences old callbacks. Destruction cancels the clock, removes the media and visibility listeners and disposes the store; Diagram manages the lifecycle of its own session and
                viewport.
            </p>
        </app-docsectiontext>
    `
})
export class DeviceTeardownMotionDoc {}
