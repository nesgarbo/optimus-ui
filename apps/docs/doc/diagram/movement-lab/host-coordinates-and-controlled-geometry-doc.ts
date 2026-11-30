import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-movement-lab-geometry-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The host owns the synthetic directions, the sampled coordinates, the frame position, the recording, the reference and the playback. <i>pose.ts</i> defines sixteen authored keyframe directions for each recording and interpolates the
                joint coordinates linearly between adjacent frames. Coordinates are unitless drawing units. The interpolation is not a physiological model and does not keep the limb length constant between keyframes.
            </p>
            <p>
                The thigh, calf and foot are three real Diagram nodes with stable IDs, and original flat contours tell the thigh, the tapered calf, the heel, the instep and the toe apart. The local joint-axis endpoints project through the public
                bounds and the center rotation onto the synthetic joint coordinates. Seat and platform are fixed context nodes and two joint-marker nodes provide the inspection. The bounds of each segment include padding around its joint axis, which
                keeps the whole heel, toe and curve control hull inside the ordinary content clipping of a node; the live and reference paths use the same local padding, so no private clipping override is needed. All nodes are flat in one world with
                no extra rotated parent. A fixed framing node covers the complete motion envelope, so scrubbing keeps manual navigation and never refits each pose. The body geometry sits in a locked layer, every edit constraint and editing shortcut
                is disabled, and the joint markers and the named selection stay interactive.
            </p>
            <p>
                A controlled store accepts each newer host pose through <i>store.synchronize(model, revision, transactionId)</i>. This is presentation synchronization and not a saved clinical edit: it writes no per-frame undo entry, it clears the
                history, and the example offers no editing or history controls. A surviving session selection and focus stay stable through frame updates, and a change of recording selects its relevant knee or ankle on purpose. Host revisions and
                synchronization IDs grow during the mounted lifetime.
            </p>
        </app-docsectiontext>
    `
})
export class MovementLabGeometryDoc {}
