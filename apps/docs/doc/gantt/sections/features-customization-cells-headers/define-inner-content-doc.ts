import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/grid-content-demo-185e30';
import { code as l2Code } from '../../listings/launch-plan-f3e23d';
import { GridContentDemo } from '../../demos/features-customization-cells-headers-grid-content-demo';

@Component({
    selector: 'gantt-features-customization-cells-headers-define-inner-content-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, GridContentDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>pGanttCellDef</i> with the column ID. Read <i>cell.value</i> to display the resolved column value. For <i>duration</i> and <i>work</i> it is the text the Grid paints, such as <i>1.5 days</i>. The harbor work register pairs each
                work item with its lead's initials and name. The review cell pairs the declared status with a physical completion meter in the status color. The Due cell formats the accepted finish from <i>cell.schedule</i>.
            </p>
            <p>
                Use <i>pGanttHeaderDef="'grid'"</i> to render a label for each column. The template reads <i>header.column</i> and uses <i>header.actions.setProjection</i> for sorting. The sorted column takes the primary icon color. The Grid keeps
                its native resize separator beside the label.
            </p>
            <p>
                Select <strong>Due</strong> to order the work by finish date. Select <strong>Review</strong> twice to reverse its sort. Focus its width separator and press <strong>Left Arrow</strong> or <strong>Right Arrow</strong> to resize it. At
                narrow widths, scroll the Grid horizontally to reach the other columns.
            </p>
        </app-docsectiontext>
        <div class="card">
            <grid-content-demo />
        </div>
        <p class="doc-section-file"><strong>GridContentDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesCustomizationCellsHeadersDefineInnerContentDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
}
