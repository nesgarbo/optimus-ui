import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/resource-roster-demo-e271df';
import { code as l2Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l3Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l4Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { code as l5Code } from '../../listings/launch-plan-f3e23d';
import { ResourceRosterDemo } from '../../demos/features-customization-resource-ui-resource-roster-demo';

@Component({
    selector: 'gantt-features-customization-resource-ui-add-dispatch-details-by-resource-kind-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode, ResourceRosterDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Supply separate definitions for <i>work</i> and <i>material</i>. The roster adds a station and capacity chip to each crew, such as <strong>Rigging crew</strong> at Pier 2, and the unit of issue to each material, such as
                <strong>Lane markers</strong> by the kit. The panel still renders each resource name and its assignment buttons. Set the project horizon so the panel can prepare the payload for these definitions.
            </p>
            <p>Select <strong>Mark loading lane</strong> under <strong>Lane markers</strong>, then switch to <strong>Tasks</strong>. The corresponding Grid row keeps its selection.</p>
        </app-docsectiontext>
        <div class="card">
            <resource-roster-demo />
        </div>
        <p class="doc-section-file"><strong>ResourceRosterDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>LaunchPlan.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                A child inside a row definition can inject <i>GANTT_RESOURCE_CONTEXT</i> from the resources entry point. To include custom resource content in a report, use a
                <a [routerLink]="'/gantt/features/data-export/portable-content'" class="doc-link">portable representation</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationResourceUiAddDispatchDetailsByResourceKindDoc {
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
}
