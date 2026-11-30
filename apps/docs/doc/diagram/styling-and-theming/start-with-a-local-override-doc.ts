import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-styling-and-theming-start-with-a-local-override-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The Diagram tokens come from the active theme preset, and the structural stylesheet loads with the components. Put application overrides on a class of your own. Every preset exposes the same Diagram roles as CSS variables.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Put the class on the root, or on a common wrapper around the root and controls. A viewport override affects nodes, labels and graphics inside it; sibling toolbars and panels need their own scope or a shared ancestor.
                <i>light-dark()</i> follows the applicable <i>color-scheme</i>; use your application's light/dark mode configuration rather than forcing every example into one mode.
            </p>
        </app-docsectiontext>
    `
})
export class StylingAndThemingStartWithALocalOverrideDoc {
    code1 = {
        scss: `/* The Diagram tokens come from the active preset and the structural CSS loads with the components. */
.review-diagram {
    --p-diagram-node-background: light-dark(#eff6ff, #172554);
    --p-diagram-node-border-color: light-dark(#1e40af, #93c5fd);
    --p-diagram-connector-color: light-dark(#1e40af, #93c5fd);
    --p-diagram-selection-color: light-dark(#1d4ed8, #bfdbfe);
    --p-diagram-connector-adornment-background: var(--p-diagram-node-background);
}`
    };
}
