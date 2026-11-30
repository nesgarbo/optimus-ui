import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-rack-builder-capacity-history-and-reset-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Space is counted in whole rack units. A 1U module at U16 fits, but a 2U module there extends past the rack and is rejected. Free units in total do not guarantee a contiguous slot. The capacity preset of 1200 W or 600 W per rack is a
                viewing scenario: it warns but never blocks a valid placement. All draw values are integer watts and are not an electrical or thermal certification.
            </p>
            <p>
                Undo and Redo use the store history. Every placement, move, removal and changed reset is one entry; cancelling and rejected candidates create none. Reset restores the five devices, Compute sled, Rack A at U8, the 1200 W preset and the
                view that suits the width. Undoing a reset restores the previous model and keeps the reset controls.
            </p>
        </app-docsectiontext>
    `
})
export class RackBuilderCapacityHistoryAndResetDoc {}
