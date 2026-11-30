import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-aircraft-cabin-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The aircraft is a locked frame. Its outline, cockpit, windows, aisle, exits and service areas render through a custom node template. The 120 seats are fixed symbol nodes made with <i>createDiagramSymbolNode</i> and a definition
                registered in a <i>createDiagramSymbolRegistry()</i> registry. The two sections hold 48 and 72 seats. There is no separate canvas or DOM geometry adapter.
            </p>
            <p>
                One managed store owns the IDs, layers, geometry and symbol references. The root session owns selection, focus, pan, zoom, fit and reveal. Per-node editing constraints forbid move, resize, rotate, delete, duplicate, connect, ports and
                content edits, and the demo offers no history actions.
            </p>
            <p>
                The host owns one immutable passenger-to-seat map. Initials, strip IDs, fee totals, conflicts and seat ownership all derive from it. Selecting or focusing a seat is only inspection and never creates a second basket. Assignments and
                preferences do not change the diagram model and add no undo entries. Both <b>Review seat</b> and the pointer seat buttons open a proposal in a dialog; only confirmation saves, after revalidating the party, the preference and the
                previous assignments against the reviewed snapshot. A stale review is rejected with recovery copy instead of applying an unreviewed seat or total.
            </p>
            <p>
                Availability, positions, row groups and fees are static fixture data. The party uses the first one to four fictional names, and shrinking it releases the removed passengers' seats. A together suggestion is dropped when the passenger,
                section, row, preference or an assignment changes, and it is checked again before review and confirmation. The search never crosses an aisle, a row or a section.
            </p>
        </app-docsectiontext>
    `
})
export class AircraftCabinOwnershipDoc {}
