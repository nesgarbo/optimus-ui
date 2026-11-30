import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-aircraft-cabin-scope-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                This is a synthetic, finite, in-memory selection example. The booking-style confirmation is local demonstration state: no reservation, checkout, purchase, persistence, inventory service, operational passenger data or airline-specific
                safety and eligibility interpretation. It claims no cabin certification and no performance benchmark. The very small overview seats are for orientation only; the named row controls provide the close view.
            </p>
            <p>See <i>Symbols</i>, <i>Pan and zoom</i>, <i>Permissions</i>, <i>Node UI</i> and <i>Styling and theming</i> in these docs for the public contracts the example builds on.</p>
        </app-docsectiontext>
    `
})
export class AircraftCabinScopeDoc {}
