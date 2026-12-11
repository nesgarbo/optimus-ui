import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-style-style-tasks-and-dependencies-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>--p-gantt-task-radius</i> and <i>--p-gantt-dependency-color</i> on the same root. In the example, Harbor rounds the bars with 3 pixels and Ledger uses square corners. Both themes use their milestone color for the resting
                dependency strokes and arrowheads. Scroll to see the link from <strong>Load test</strong> to <strong>Back in service</strong>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Use the existing focus token for link hover, related links, valid previews, and the focus halo.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationStyleStyleTasksAndDependenciesDoc {
    readonly code1: Code = {
        scss: `.refit-theme {
    --p-gantt-task-radius: 3px;
    --p-gantt-dependency-color: light-dark(#0e5964, #7dd3df);
    --p-gantt-focus-color: light-dark(#713f12, #fde68a);
}`
    };
}
