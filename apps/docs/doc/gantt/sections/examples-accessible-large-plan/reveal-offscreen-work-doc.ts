import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-examples-accessible-large-plan-reveal-offscreen-work-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                When calculation completes, enter a task name in <strong>Find task</strong> and choose <strong>Reveal</strong>. The example begins with an offscreen task name. The runtime mounts the logical row before moving focus. Enter the grid,
                navigate cells, press F2 to edit, and use Escape to cancel. Tab leaves the grid. Selection and focus have separate meanings.
            </p>
            <p>The dependency editor provides keyboard and single-pointer controls, including relationship type and lag. New dependencies pass the real native event through the same synchronous creation review as timeline authoring.</p>
        </app-docsectiontext>
    `
})
export class GanttExamplesAccessibleLargePlanRevealOffscreenWorkDoc {}
