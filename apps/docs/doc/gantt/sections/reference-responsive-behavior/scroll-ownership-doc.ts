import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-responsive-behavior-scroll-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The workspace owns shared vertical scrolling for the task rows. The Grid and Timeline each have a horizontal scroll range.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceResponsiveBehaviorScrollOwnershipDoc {}
