import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-geometry-and-state-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the <a routerLink="/diagram" fragment="data-attributes-identity" class="doc-link">data attributes</a> for the identity and the interaction state of an entity. Nodes use <i>data-selected='true'</i>, and connectors use the
                <i>p-diagram-connector-selected</i> class and <i>:focus-visible</i>. A selected or focused connector replaces its ordinary color with the selection color and keeps its saved dash and marker geometry. The runtime shapes, compartments,
                routes, ports and handle positions come from the scene: decorative CSS never changes the hit testing, the saved bounds, the clipping of parent containers or the export paint. The corner radius token changes the visible corners of the
                content of a card.
            </p>
            <p>
                The editor parts are built from Optimus UI components and also consume their tokens: a local Diagram accent is not a replacement for the theme of those components. Overlays that the Optimus components append to the body inherit the
                overlay theme of the application, not a Diagram wrapper.
            </p>
        </app-docsectiontext>
    `
})
export class ThemingGeometryAndStateDoc {}
