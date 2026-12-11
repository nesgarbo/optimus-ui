import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-performance-worker-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The root owns the Worker for an eligible managed <i>[value]</i>. If the Worker is unavailable or its result cannot be used, the same Store calculates in process. With a supplied Store, the application can own its Worker through the
                public adapter. See <a [routerLink]="'/gantt/features/performance/worker'" class="doc-link">Run calculation in a Worker</a> for deployment and teardown.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferencePerformanceWorkerOwnershipDoc {}
