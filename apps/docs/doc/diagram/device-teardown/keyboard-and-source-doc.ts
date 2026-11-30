import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-device-teardown-keyboard-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Tab reaches the buttons, the housing checkboxes and the numbered outline. Enter or Space activates a button and Space toggles a checkbox. The outline is a named keyboard equivalent for every drawing part, so the canvas targets stay
                out of the Tab sequence, and keyboard inspection keeps the focus in the outline. Escape anywhere in the example clears the inspection, and Clear or Escape from a drawing or inspection control returns focus to the matching outline
                item. Revealing a hidden housing moves focus to <b>Isolate part</b> once it is enabled, only when the disappearing <b>Reveal layer</b> button owned the focus. After the last step or a finished transition the focus moves to
                <b>Assemble device</b>
                only if the action that became disabled owned it.
            </p>
            <p>
                Wide and narrow views both frame the portrait tablet at a readable size first. <b>Separate parts</b> frames the complete layout, and Fit parts, Fit device, zoom and pan stay available. Full names wrap in the outline and the detail.
                The inspection controls sit above the canvas and the description sits right below it, ahead of the outline, so neither covers the drawing.
            </p>
            <p>
                The source above is one component that depends on four helpers beside it: <i>fixture.ts</i>, <i>scene.ts</i>, <i>clock.ts</i> and <i>styles.ts</i>. Keep their imports together. The dependencies are <i>@openng/optimus-ui/diagram</i>,
                Angular forms, the Optimus UI Button and Checkbox and PrimeIcons classes. Keep the active theme and the Diagram styling. The home screen of the tablet is illustrative and not a set of interactive apps. Screen, enclosure and board text
                use theme-aware foregrounds matched to their material, and the dark chip keeps a light marking in both themes. The artwork is inline SVG in the node template, with no external images, fonts or rendering libraries.
            </p>
        </app-docsectiontext>
    `
})
export class DeviceTeardownKeyboardDoc {}
