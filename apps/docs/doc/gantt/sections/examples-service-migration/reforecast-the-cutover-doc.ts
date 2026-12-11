import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-service-migration-reforecast-the-cutover-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose <strong>Add 8 h to mirroring</strong> to extend <strong>Mirror requests</strong> by one working day. The selected <strong>Cutover signed</strong> row reports the forecast finish variance in elapsed hours against the signed
                plan. The toolbar shows the resulting forecast date. The variance moves from <strong>+4 h</strong> to <strong>+75 h</strong> as the cutover crosses the weekend. Choose <strong>Undo</strong> to restore the previous forecast.
            </p>
            <p>
                Toggle <strong>Signed baseline</strong> to show or hide the signed bars. Focus or hover over a task to compare its signed and forecast dates and read its next runbook action. The signed dates remain fixed while the forecast
                recalculates. <a [routerLink]="'/gantt/features/tasks/baselines'" class="doc-link">Baselines</a>
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesServiceMigrationReforecastTheCutoverDoc {}
