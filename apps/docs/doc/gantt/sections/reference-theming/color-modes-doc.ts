import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-theming-color-modes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The Gantt tokens read semantic variables such as <i>--p-content-background</i> and <i>--p-text-color</i>. Set your application's color scheme on the same ancestor that provides the theme variables so the Gantt and its controls follow
                the same mode.
            </p>
            <p>
                The shared mapping drives the timeline markers. Baselines use the theme's muted text color. The today line and its header marker use primary 700 in light mode when available and the theme's primary color in dark mode. The
                <i>--p-gantt-baseline-color</i> and <i>--p-gantt-today-color</i> overrides can be set on the chart or inherited from an ancestor. Without the theme tokens, baselines use the Gantt muted color when available, and both markers can use
                the chart's text color.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceThemingColorModesDoc {}
