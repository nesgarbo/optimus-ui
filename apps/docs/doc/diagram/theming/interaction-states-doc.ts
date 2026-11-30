import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-interaction-states-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Check the ordinary, selected, focus-visible, hovered, unavailable, disabled and pending states. Palette items, ports, handles, guide previews, overlays and status feedback use different roles. Keyboard focus must stay visible even
                when you customize the selection color, since the focus ring of the viewport is <i>diagram.selection.focus.color</i>. After a font change that affects geometry, invalidate the measurements as shown in
                <a routerLink="/diagram" fragment="geometry-and-measurement-usage" class="doc-link">Geometry and measurement</a>.
            </p>
            <p>
                Under <i>prefers-reduced-motion: reduce</i> the viewport turns off the transitions and animations of everything inside it. Custom motion elsewhere in your application needs its own handling. No shared forced-colors profile certifies
                every authored symbol or editor part, and media emulation establishes only the emulated conditions, not a qualification with physical devices or assistive technology. See
                <a routerLink="/diagram" fragment="accessibility-usage" class="doc-link">Accessibility</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ThemingInteractionStatesDoc {}
