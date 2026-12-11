import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-private-reporting-produce-the-complete-report-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                In <strong>Plan history</strong>, capture both baselines and collapse the WBS. Open <strong>Visual output</strong>, choose a local embeddable TrueType font, and select a format. The output widget reviews the same complete accepted
                graph, including collapsed and offscreen tasks, manual work, splits, and baselines. Custom task names have a separate portable representation.
            </p>
            <p>
                The application receives bytes and downloads them only after an explicit action. <a [routerLink]="'/gantt/features/data-export/visual-output'" class="doc-link">Output</a> describes pagination, supplied assets, supported fonts and
                scripts, loss review, print lifetime, and raster limits.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesPrivateReportingProduceTheCompleteReportDoc {}
