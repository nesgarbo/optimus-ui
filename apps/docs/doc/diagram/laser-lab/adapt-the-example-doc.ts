import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-laser-lab-adapt-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The source above is the demo component. It needs three local helpers beside it: <i>levels.ts</i>, <i>solver.ts</i> and <i>playback.ts</i>. Keep them together or update the import paths. Follow the first diagram of the architecture
                page for package and theme setup. The example uses the Optimus UI Button and InputText directives and PrimeIcons classes, and its SVG content and CSS are part of the demo source. No external art assets are needed.
            </p>
            <p>
                Replace the fixture in <i>levels.ts</i> with your own bounded bench. Give each object a stable ID and keep the local horizontal reflective line of the mirror, or change its artwork and the <i>sceneOptics</i> endpoints together. A
                different bench size also needs a new solver boundary. Edit the node templates to change the symbols without replacing the Diagram selection and rotation behavior. Add a rule to the pure solver, test its geometric edge cases and then
                adjust the result copy. The surrounding controls are independent of the runtime: HTML controls can call the same public session commands in a headless or Tailwind application.
            </p>
            <p>
                Keyboard users can choose named mirrors, edit the native numeric angle field, press the rotation buttons and use all playback and history controls. Tab to a Diagram rotation handle and press Enter or Space for a 15° turn. Native field
                editing keeps its normal keyboard behavior. A pointer rotation has no hidden rounding after the gesture; use Shift for a snapped gesture.
            </p>
        </app-docsectiontext>
    `
})
export class LaserLabAdaptDoc {}
