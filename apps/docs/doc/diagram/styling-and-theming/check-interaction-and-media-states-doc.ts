import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-styling-and-theming-check-interaction-and-media-states-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Review ordinary, selected, keyboard-focused, hovered, disabled, unavailable and pending states in both color modes. Include port/handle contrast, hollow marker surfaces, inline label editing, grid/ruler legibility and
                invalid-connection feedback. Keep selection distinct from the visible keyboard focus treatment. Avoid changing runtime positions or hit areas through decorative CSS; the scene still owns bounds, routes, clipping and handle geometry.
            </p>
            <p>
                Shared styles reduce their owned transitions under <i>prefers-reduced-motion: reduce</i>; custom animation needs its own handling. There is no shared forced-colors profile that certifies every authored symbol, application node or
                dependency control. See Accessibility for the actual interaction contract and validation limits.
            </p>
        </app-docsectiontext>
    `
})
export class StylingAndThemingCheckInteractionAndMediaStatesDoc {}
