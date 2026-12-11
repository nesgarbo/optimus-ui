import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/timeline-headers-demo-9d1b39';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { TimelineHeadersDemo } from '../../demos/features-customization-cells-headers-timeline-headers-demo';

@Component({
    selector: 'gantt-features-customization-cells-headers-add-phases-to-the-timeline-header-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode, TimelineHeadersDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>pGanttHeaderDef="'timeline'"</i> to define the lower-tier caption. On the week scale, each caption receives the range of one week. The example labels each week with its ISO week number and start date, looks up a phase by
                <i>range.start</i> in the plan's time zone, and tints named phases with their own color. The work bars pick up the same phase colors through <i>data-task-id</i> selectors. The Timeline renders the upper tier and calculates interval
                positions.
            </p>
            <p>
                Choose <strong>Wide</strong> to show the start date beside the phase name, or <strong>Compact</strong> to keep only the week number and phase. Scroll the Timeline to see <strong>Trials</strong> and <strong>Sign-off</strong>. The week
                number stays visible when there is too little space for the rest.
            </p>
        </app-docsectiontext>
        <div class="card">
            <timeline-headers-demo />
        </div>
        <p class="doc-section-file"><strong>TimelineHeadersDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>See <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a> for the header and cell payloads.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationCellsHeadersAddPhasesToTheTimelineHeaderDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
}
