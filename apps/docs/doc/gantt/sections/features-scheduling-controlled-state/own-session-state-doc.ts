import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-scheduling-controlled-state-own-session-state-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Bind the root's selection, expanded summaries, view, or projection when the application owns that state. Handle the matching change outputs or use two-way binding. A projection change changes the view and leaves the authored revision
                intact.
            </p>
            <p>Omit <i>expanded</i> to open summaries when they first appear, including during later edits. An explicit list controls which summaries are open, and deleting a task removes its references from selection and expansion.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesSchedulingControlledStateOwnSessionStateDoc {}
