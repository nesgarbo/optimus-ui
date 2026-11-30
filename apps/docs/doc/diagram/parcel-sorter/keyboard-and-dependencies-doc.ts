import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-parcel-sorter-keyboard-and-dependencies-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Tab reaches the buttons, the selects and the checkboxes. Every diverter in the scene has a named companion select, and parcel selection has the <b>Inspect parcel</b> select. The scene buttons stay out of the Tab sequence so a zoomed
                view does not trap keyboard users in small targets. After a run ends or the last step is taken, focus moves to <b>Reset</b> only when the disabled action held it. <b>Clear</b> returns focus to the checkbox of its bay.
            </p>
            <p>On narrow screens the view starts at 70% zoom around the intake and the first diverter; pan to reach the second junction. <b>Reset</b> restores that view and the fit button shows the whole line.</p>
            <p>
                The source consists of the demo component, the state, the scene, the clock, the styles and a small icon component. It imports <i>&#64;openng/optimus-ui/diagram</i>, <i>&#64;openng/optimus-ui/button</i>,
                <i>&#64;openng/optimus-ui/select</i> and <i>&#64;openng/optimus-ui/checkbox</i>.
            </p>
        </app-docsectiontext>
    `
})
export class ParcelSorterKeyboardAndDependenciesDoc {}
