import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-rack-builder-keyboard-and-lifecycle-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Open the named selects with the keyboard, move with the arrows or Home and End, and press Enter. The numbered unit buttons form the keyboard equivalent of dragging: arrows move to the adjacent unit, Home picks U16 and End picks U1.
                The name of each button includes the rack and the candidate announces its whole interval. A polite status region reports results and rejections, and color is never the only signal. <b>Cancel</b>, <b>Remove</b> and Undo hand focus to
                the stable Place or Move action when the control that held it disappears.
            </p>
            <p>
                Nothing plays, animates or commits later. On destruction the host unsubscribes from the store and disposes it, and Diagram cleans up its session and observers. The fixtures are finite; there is no device discovery, control,
                persistence or performance claim, and the custom content makes no portable export-fidelity claim.
            </p>
        </app-docsectiontext>
    `
})
export class RackBuilderKeyboardAndLifecycleDoc {}
