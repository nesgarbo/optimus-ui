import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-responsive-behavior-layout-rules-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Give the workspace a bounded height. Sticky headers stay aligned with their respective content.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceResponsiveBehaviorLayoutRulesDoc {}
