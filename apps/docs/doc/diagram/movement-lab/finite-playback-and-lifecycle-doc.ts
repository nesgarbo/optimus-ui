import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-movement-lab-playback-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>MotionPlayback</i> is a bounded host clock with an injected scheduler. Normal playback uses requestAnimationFrame and the elapsed time and interpolates the sixteen keyframes at 300 ms spacing; the end is exact and finite. Pause
                cancels the scheduled callback, and seek, Step, Reset, a recording change and pinning the reference pause first. A generation token fences stale callbacks, and disposal also rejects later seek and play requests.
            </p>
            <p>
                A visibility listener pauses the clock when the model becomes hidden. Destruction removes that listener and the reduced-motion listener, cancels the playback and disposes the store; Diagram owns the observers of its session and
                viewport. Reduced motion steps whole keyframes on the same finite clock with the same positions, angles, reference and endpoints, and scrubbing stays static and keyboard operable. A change of that preference pauses before it is
                adopted. There is no autoplay and no CSS pose transition.
            </p>
        </app-docsectiontext>
    `
})
export class MovementLabPlaybackDoc {}
