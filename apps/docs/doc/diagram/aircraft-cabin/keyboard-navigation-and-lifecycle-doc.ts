import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-aircraft-cabin-keyboard-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The party size, cabin section, row and preference selects use the standard keyboard behavior: open one, move with the arrows or Home and End, press Enter to select and Escape to dismiss. <i>Choose seat</i> and <b>Review seat</b> are
                the keyboard route to the pointer seat buttons, so the 120 canvas seat buttons stay out of the tab sequence and the surrounding controls remain reachable. Unavailable seats stay inspectable and reject with visible recovery copy. The
                dialog traps focus, has a named heading and supports Escape, Cancel and Close. Cancel returns focus to the review trigger; after a group is confirmed the removed trigger falls back to <b>Find seats together</b>, and continuing to an
                unseated passenger focuses that passenger in the strip.
            </p>
            <p>
                Passenger buttons expose their active state and current seat in the accessible name, and seat names include the ID, position, extra-space flag, fee and owner or availability. One polite live region announces actions and rejections
                independently of pan and zoom frames. Meaning always comes from IDs, initials and text as well as color.
            </p>
            <p>
                The full-aircraft overview favors orientation; choose a section or a row for readable IDs. Wide section views fit their seats and narrow ones center the first row. The navigation toolbar sits in a reserved gutter below the seat
                viewport so the enlarged bottom seats stay clear. Manual pan and zoom stay where the visitor leaves them until an explicit framing action or the reveal of an assigned passenger. There is no playback clock. On destruction the host
                store is disposed and Diagram cleans up its session and observers; coming back to the route creates a fresh empty party.
            </p>
        </app-docsectiontext>
    `
})
export class AircraftCabinKeyboardDoc {}
