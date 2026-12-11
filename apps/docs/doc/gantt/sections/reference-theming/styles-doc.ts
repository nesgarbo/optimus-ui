import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-theming-styles-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The Gantt reads the <i>gantt</i> design tokens of the theme registered with <i>provideOptimus</i>, so it follows the theme and its color scheme without a stylesheet import. Load application variable overrides after the theme. Tailwind
                applications keep their own setup.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceThemingStylesDoc {}
