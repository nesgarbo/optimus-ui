import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-movement-lab-customize-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The source above is one component with four helpers beside it: <i>pose.ts</i>, <i>playback.ts</i>, <i>motion-icon.ts</i> and <i>styles.ts</i>. Keep them in one folder and update the imports. The dependencies are
                <i>@openng/optimus-ui/diagram</i>, Angular forms, the Optimus UI Button, Select and Slider and PrimeIcons classes. Load the normal Diagram and theme styles. The geometry and the colors inherit the active primary and surface tokens and
                the light or dark scheme, and no raster, icon font or external motion asset is needed. Change the authored directions, lengths and joint vector definitions in <i>pose.ts</i> and keep the framing envelope large enough for every sample
                and reference.
            </p>
            <p>
                The Slider uses Angular forms to scrub whole keyframes from 0 to 15 with the pointer or with the arrows and Home and End. During playback its handle stands for the nearest whole keyframe, while the pose frame and time next to it and
                the accessible value text keep the exact fractional paused pose. Pass-through attributes of the input connect the visible label and readout without a private DOM adapter. Named choices open with the usual keys, buttons give keyboard
                Play, Pause, Step, pin and clear, Reset and navigation, and the joint markers have the same named choice, so no two small canvas buttons enter the tab sequence. Frame and time, names, angle numbers, dashed outlines and polite action
                feedback carry the state besides color. The seated study stays readable in a narrow view through the full-envelope fit.
            </p>
            <p>
                This local sample uses no real patient data, diagnosis, clinical scoring, treatment advice, backend, persistence, motion-capture device or physiological simulation. Physical touch, portable export fidelity of custom content and the
                real behavior of a hidden model need their own verification in the target environment. See the pages on controlled state, pan and zoom, content and virtualization for the public contracts.
            </p>
        </app-docsectiontext>
    `
})
export class MovementLabCustomizeDoc {}
