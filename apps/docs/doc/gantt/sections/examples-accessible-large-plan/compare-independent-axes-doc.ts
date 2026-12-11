import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-accessible-large-plan-compare-independent-axes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Select <strong>Work view</strong> to fill the screen with the plan. Select it again to return to the docs. Scroll rows, columns, and dates. In <strong>View options</strong>, choose <strong>Zero</strong> in <strong>Overscan</strong> to
                remove only the extra mounted content, or <strong>Default</strong> to restore automatic mounting. Neither choice changes the scheduling graph. RTL changes the leading grid edge. <strong>Reverse time</strong> independently reverses
                timeline display while retaining chronological relationship meaning.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesAccessibleLargePlanCompareIndependentAxesDoc {}
