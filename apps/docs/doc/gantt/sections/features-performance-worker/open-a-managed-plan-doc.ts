import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-performance-worker-open-a-managed-plan-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                When the browser opens an eligible managed plan through <i>[value]</i>, Gantt starts and owns a module Worker. Deploy the emitted Worker and any chunks with the application. If your site uses a Content Security Policy (CSP), allow
                same-origin Workers with <i>worker-src 'self'</i>.
            </p>
            <p>
                The managed Store calculates in process during server rendering or if the browser cannot use the Worker. Gantt disposes the Worker with the Store. To start a managed plan in process, pass <i>[useWorker]="false"</i> when you open it.
                Gantt reads the flag when it opens a valid model reference. Changing the flag alone preserves the current Store and history.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesPerformanceWorkerOpenAManagedPlanDoc {}
