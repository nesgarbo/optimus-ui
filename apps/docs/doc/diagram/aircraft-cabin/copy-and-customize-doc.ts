import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-aircraft-cabin-customize-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The source above is one component. It depends on four helpers next to it: <i>fixture.ts</i>, <i>assignments.ts</i>, <i>cabin-icon.ts</i> and <i>styles.ts</i>. Keep them in one folder and point the imports at it. Import
                <i>DiagramModule</i>, <i>DiagramRoot</i>, <i>DiagramCommandButton</i>, <i>createDiagramStore</i>, <i>createDiagramSymbolRegistry</i> and <i>createDiagramSymbolNode</i> from <i>@openng/optimus-ui/diagram</i>. The surrounding controls
                use the Optimus UI Button, Select and Dialog with Angular forms, and the icons are PrimeIcons classes. Load the Diagram styles and a theme from your application setup; the local styles use the same surface, text and primary tokens. No
                raster or external asset is required.
            </p>
            <p>
                Change <i>SEAT_SYMBOL</i> to draw another seat. Change row placement, sections, unavailable IDs, extra-space flags or the integer fee attributes in <i>fixture.ts</i>, and keep the model IDs unique. Change <i>PASSENGERS</i> for other
                fictional labels. <i>assignments.ts</i> holds the pure one-to-one validation, the preference predicate, the adjacent-group search, the review and confirm validation and the fee functions; adjust them when you introduce another seating
                pattern.
            </p>
            <p>
                The aircraft template draws the vector paths from <i>fixture.ts</i>. <i>AIRCRAFT_BOUNDS</i> defines both the frame of the aircraft node and the SVG view box. When you change the silhouette, keep those bounds aligned and large enough
                for every contour, and keep all seats and service areas inside the body.
            </p>
        </app-docsectiontext>
    `
})
export class AircraftCabinCustomizeDoc {}
