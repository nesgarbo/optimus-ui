import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-engineering-delivery-change-the-release-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Enable <strong>Baselines</strong> to show both captured baselines, then select <strong>Delay design by one day</strong>. Inspect the dependent dates and release milestone. In the toolbar, select <strong>Undo</strong> once to restore
                the complete cascade. Baseline captures remain separate from the edit.
            </p>
        </app-docsectiontext>
    `
})
export class GanttExamplesEngineeringDeliveryChangeTheReleaseDoc {}
