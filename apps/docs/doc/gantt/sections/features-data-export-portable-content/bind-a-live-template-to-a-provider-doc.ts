import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-data-export-portable-content-bind-a-live-template-to-a-provider-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                When the chart uses a custom cell, task bar, or resource definition, attach an <i>exportRepresentationId</i> to that definition. Omit <i>content</i> so the capture uses the current root's resolved bindings. Supply the matching
                provider in the report options.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The <a [routerLink]="'/gantt/examples/private-reporting'" class="doc-link">Private reporting example</a> uses this pattern for its task-name cell. See
                <a [routerLink]="'/gantt/features/customization/cells-headers'" class="doc-link">Cells and headers</a>, <a [routerLink]="'/gantt/features/customization/taskbar-templates'" class="doc-link">Task bar templates</a>, and
                <a [routerLink]="'/gantt/features/customization/resource-ui'" class="doc-link">Resource UI</a> for the live definitions.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportPortableContentBindALiveTemplateToAProviderDoc {
    readonly code1: Code = {
        html: `<strong *pGanttCellDef="'name'; exportRepresentationId: 'report-name'; let cell"> {{ cell.task.name }} </strong>`
    };
}
