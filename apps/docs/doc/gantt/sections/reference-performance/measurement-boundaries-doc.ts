import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-performance-measurement-boundaries-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Separate validated-memory handoff, first meaningful viewport, complete schedule readiness, headless calculation, provisional feedback, and settled edits. Cold worker and module loading differ from warm calculation. Record startup and
                edit distributions, failures, timeouts, mounted bounds, ten-second scroll frames, and retained JavaScript heap including workers and history. Process RSS is a different measure.
            </p>
            <p>
                A small successor edit does not establish full-cascade performance. Import, tabular export, SVG, PDF pagination, assets, cancellation, and retained memory need their own measurements. This reference makes no unmeasured performance
                guarantee.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferencePerformanceMeasurementBoundariesDoc {}
